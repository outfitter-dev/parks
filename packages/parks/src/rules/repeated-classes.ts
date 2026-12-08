/**
 * Advisory detector for repeated utility class groups across JSX files.
 *
 * Normalizes each element's static class list into a sorted, deduplicated set,
 * hashes it, counts occurrences across files and enclosing components, and
 * reports groups that pass configurable thresholds so authors can promote them
 * to a theme token, CSS utility, or shared component.
 */

import { createHash } from "node:crypto";
import path from "node:path";

import { parse } from "@babel/parser";
import type { ParserOptions } from "@babel/parser";
import {
  isArrowFunctionExpression,
  isCallExpression,
  isClassDeclaration,
  isFunctionDeclaration,
  isFunctionExpression,
  isIdentifier,
  isJSXAttribute,
  isJSXExpressionContainer,
  isJSXIdentifier,
  isJSXOpeningElement,
  isStringLiteral,
  isTemplateLiteral,
  isVariableDeclarator,
} from "@babel/types";
import type { Expression, Node } from "@babel/types";

export type ClassGroupCategory = "colour" | "spacing" | "typography" | "mixed";

export type ClassGroupLocation = {
  readonly file: string;
  readonly line: number;
  readonly component: string;
};

export type RepeatedClassGroup = {
  readonly rule: "repeated-class-group";
  readonly hash: string;
  readonly classes: readonly string[];
  readonly classList: string;
  readonly count: number;
  readonly fileCount: number;
  readonly componentCount: number;
  readonly category: ClassGroupCategory;
  readonly tokenizable: boolean;
  readonly impact: number;
  readonly suggestedName: string;
  readonly message: string;
  readonly locations: readonly ClassGroupLocation[];
};

export type RepeatedClassOptions = {
  readonly minCount?: number;
  readonly minFiles?: number;
  readonly minClasses?: number;
  readonly maxClasses?: number;
};

export type SourceFile = {
  readonly file: string;
  readonly content: string;
};

export const DEFAULT_REPEATED_CLASS_OPTIONS: Required<RepeatedClassOptions> = {
  minCount: 3,
  minFiles: 2,
  minClasses: 2,
  maxClasses: 12,
};

const parserOptions: ParserOptions = {
  plugins: ["jsx", "typescript"],
  sourceType: "unambiguous",
  errorRecovery: true,
};

const CLASS_HELPERS = new Set(["cn", "cnState", "clsx", "cx", "twMerge"]);
const TYPOGRAPHY_TOKEN =
  /^(?:text-(?:xs|sm|base|lg|\d?xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|trim|trim-start|ui-[a-z-]+)(?:\/[\w.-]+)?|font-|leading-|tracking-|uppercase|lowercase|capitalize|normal-case|italic|not-italic|underline|no-underline|line-through|underline-offset-|truncate|line-clamp-|whitespace-|tabular-nums|antialiased|label-lift)/u;
const SPACING_TOKEN =
  /^-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y|inset|inset-x|inset-y|top|right|bottom|left|start|end|w|h|size|min-w|max-w|min-h|max-h)-/u;
const COLOUR_TOKEN =
  /^(?:bg-|text-|border-(?!0\b|2\b|4\b|8\b|x\b|y\b|t\b|b\b|l\b|r\b|s\b|e\b|solid|dashed|dotted|double|none|collapse|separate)|ring-(?!0\b|1\b|2\b|3\b|4\b|8\b|inset\b)|inset-ring-(?!0\b|1\b|2\b)|fill-|stroke-(?!0\b|1\b|2\b)|outline-(?!none|hidden|0\b|1\b|2\b|4\b|offset-)|decoration-(?!solid|double|dotted|dashed|wavy|\d)|accent-|caret-|from-|via-|to-|shadow(?:-|$)|opacity-)/u;

/** Strips leading Tailwind variant prefixes while preserving colons inside `[...]` and `(...)`. */
function stripVariants(token: string): string {
  let bracketDepth = 0;
  let parenDepth = 0;
  let quote: string | null = null;
  let lastSeparator = -1;

  for (let index = 0; index < token.length; index += 1) {
    const ch = token[index];
    if (ch === "\\") {
      index += 1;
      continue;
    }
    if (quote !== null) {
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "[") {
      bracketDepth += 1;
    } else if (ch === "]") {
      bracketDepth = Math.max(0, bracketDepth - 1);
    } else if (ch === "(") {
      parenDepth += 1;
    } else if (ch === ")") {
      parenDepth = Math.max(0, parenDepth - 1);
    } else if (ch === ":" && bracketDepth === 0 && parenDepth === 0) {
      lastSeparator = index;
    }
  }
  return lastSeparator === -1 ? token : token.slice(lastSeparator + 1);
}

function classifyToken(token: string): ClassGroupCategory {
  const base = stripVariants(token);
  if (TYPOGRAPHY_TOKEN.test(base)) {
    return "typography";
  }
  if (SPACING_TOKEN.test(base)) {
    return "spacing";
  }
  if (COLOUR_TOKEN.test(base)) {
    return "colour";
  }
  return "mixed";
}

function classifyGroup(classes: readonly string[]): ClassGroupCategory {
  const kinds = new Set(classes.map(classifyToken));
  if (kinds.size === 1) {
    const [only] = kinds;
    return only ?? "mixed";
  }
  return "mixed";
}

function slugPart(token: string): string {
  return stripVariants(token)
    .replaceAll(/[^a-z0-9-]+/giu, "-")
    .replaceAll(/^-+|-+$/gu, "")
    .toLowerCase();
}

function suggestName(
  category: ClassGroupCategory,
  classes: readonly string[]
): string {
  const prefix = category === "mixed" ? "ui" : category;
  const parts = classes
    .map(slugPart)
    .filter((part) => part.length > 0)
    .slice(0, 3);
  return parts.length > 0 ? `${prefix}-${parts.join("-")}` : `${prefix}-group`;
}

function extractStaticStrings(node: Expression): string[] {
  if (isStringLiteral(node)) {
    return [node.value];
  }
  if (isTemplateLiteral(node) && node.expressions.length === 0) {
    return node.quasis.map((quasi) => quasi.value.cooked ?? quasi.value.raw);
  }
  if (
    isCallExpression(node) &&
    isIdentifier(node.callee) &&
    CLASS_HELPERS.has(node.callee.name)
  ) {
    const out: string[] = [];
    for (const arg of node.arguments) {
      if (isStringLiteral(arg)) {
        out.push(arg.value);
      } else if (isTemplateLiteral(arg) && arg.expressions.length === 0) {
        out.push(
          ...arg.quasis.map((quasi) => quasi.value.cooked ?? quasi.value.raw)
        );
      }
    }
    return out;
  }
  return [];
}

function normalizeClasses(chunks: readonly string[]): string[] {
  const tokens = new Set<string>();
  for (const chunk of chunks) {
    for (const raw of chunk.split(/\s+/u)) {
      if (raw.length > 0) {
        tokens.add(raw);
      }
    }
  }
  return [...tokens].toSorted();
}

function isComponentName(name: string): boolean {
  return /^[A-Z][A-Za-z0-9_]*$/u.test(name);
}

function enclosingComponent(node: Node): string | null {
  if (
    (isFunctionDeclaration(node) || isClassDeclaration(node)) &&
    node.id &&
    isComponentName(node.id.name)
  ) {
    return node.id.name;
  }
  if (
    isVariableDeclarator(node) &&
    isIdentifier(node.id) &&
    isComponentName(node.id.name) &&
    node.init &&
    (isArrowFunctionExpression(node.init) || isFunctionExpression(node.init))
  ) {
    return node.id.name;
  }
  return null;
}

type RawOccurrence = {
  readonly classes: readonly string[];
  readonly location: ClassGroupLocation;
};

function isAstNode(value: unknown): value is Node {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string"
  );
}

function extractOpeningElementOccurrences(
  node: Extract<Node, { type: "JSXOpeningElement" }>,
  file: string,
  component: string,
  occurrences: RawOccurrence[]
): void {
  for (const attr of node.attributes) {
    if (
      !isJSXAttribute(attr) ||
      !isJSXIdentifier(attr.name, { name: "className" }) ||
      !attr.value
    ) {
      continue;
    }
    let chunks: string[] = [];
    if (isStringLiteral(attr.value)) {
      chunks = [attr.value.value];
    } else if (
      isJSXExpressionContainer(attr.value) &&
      attr.value.expression.type !== "JSXEmptyExpression"
    ) {
      chunks = extractStaticStrings(attr.value.expression);
    }
    const classes = normalizeClasses(chunks);
    if (classes.length > 0) {
      occurrences.push({
        classes,
        location: {
          file,
          line: attr.loc?.start.line ?? node.loc?.start.line ?? 1,
          component,
        },
      });
    }
  }
}

const AST_METADATA_KEYS = new Set(["loc", "start", "end", "extra"]);

function scanFile(file: string, content: string): RawOccurrence[] {
  let ast: Node;
  try {
    ast = parse(content, parserOptions);
  } catch {
    return [];
  }
  const fallbackComponent = path.basename(file, path.extname(file));
  const occurrences: RawOccurrence[] = [];

  const visit = (node: unknown, currentComponent: string): void => {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item, currentComponent);
      }
      return;
    }
    if (!isAstNode(node)) {
      return;
    }
    const nextComponent = enclosingComponent(node) ?? currentComponent;

    if (isJSXOpeningElement(node)) {
      extractOpeningElementOccurrences(node, file, nextComponent, occurrences);
    }

    for (const [key, value] of Object.entries(node)) {
      if (AST_METADATA_KEYS.has(key)) {
        continue;
      }
      visit(value, nextComponent);
    }
  };

  visit(ast, fallbackComponent);
  return occurrences;
}

/**
 * Finds repeated utility class groups across a set of JSX/TSX source files.
 * Results are deterministic for any input ordering.
 */
export function findRepeatedClassGroups(
  files: readonly SourceFile[],
  options: RepeatedClassOptions = {}
): RepeatedClassGroup[] {
  const minCount = options.minCount ?? DEFAULT_REPEATED_CLASS_OPTIONS.minCount;
  const minFiles = options.minFiles ?? DEFAULT_REPEATED_CLASS_OPTIONS.minFiles;
  const minClasses =
    options.minClasses ?? DEFAULT_REPEATED_CLASS_OPTIONS.minClasses;
  const maxClasses =
    options.maxClasses ?? DEFAULT_REPEATED_CLASS_OPTIONS.maxClasses;

  const grouped = new Map<
    string,
    { classes: readonly string[]; locations: ClassGroupLocation[] }
  >();

  for (const { file, content } of files) {
    for (const occurrence of scanFile(file, content)) {
      if (
        occurrence.classes.length < minClasses ||
        occurrence.classes.length > maxClasses
      ) {
        continue;
      }
      const key = occurrence.classes.join(" ");
      const existing = grouped.get(key);
      if (existing) {
        existing.locations.push(occurrence.location);
      } else {
        grouped.set(key, {
          classes: occurrence.classes,
          locations: [occurrence.location],
        });
      }
    }
  }

  const findings: RepeatedClassGroup[] = [];
  for (const [classList, entry] of grouped) {
    const locations = entry.locations.toSorted(
      (a, b) =>
        a.file.localeCompare(b.file) ||
        a.line - b.line ||
        a.component.localeCompare(b.component)
    );
    const fileCount = new Set(locations.map((loc) => loc.file)).size;
    const componentCount = new Set(
      locations.map((loc) => `${loc.file}#${loc.component}`)
    ).size;
    if (locations.length < minCount || fileCount < minFiles) {
      continue;
    }
    const category = classifyGroup(entry.classes);
    const tokenizable = category !== "mixed" && entry.classes.length <= 6;
    const impact = locations.length * fileCount * entry.classes.length;
    const suggestedName = suggestName(category, entry.classes);
    const hash = createHash("sha256")
      .update(classList)
      .digest("hex")
      .slice(0, 12);
    const noun = componentCount === 1 ? "component" : "components";
    const target = tokenizable ? "a token or utility" : "a token or component";
    findings.push({
      rule: "repeated-class-group",
      hash,
      classes: entry.classes,
      classList,
      count: locations.length,
      fileCount,
      componentCount,
      category,
      tokenizable,
      impact,
      suggestedName,
      message: `\`${classList}\` appears ${locations.length} times in ${componentCount} ${noun}; consider ${target}.`,
      locations,
    });
  }

  return findings.toSorted(
    (a, b) =>
      b.impact - a.impact ||
      b.count - a.count ||
      b.fileCount - a.fileCount ||
      a.classList.localeCompare(b.classList)
  );
}
