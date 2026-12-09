import { parse, parseExpression } from "@babel/parser";
import type { ParserOptions } from "@babel/parser";
import {
  isBooleanLiteral,
  isJSXAttribute,
  isJSXElement,
  isJSXExpressionContainer,
  isJSXFragment,
  isJSXIdentifier,
  isJSXText,
  isStringLiteral,
  isTemplateLiteral,
  traverseFast,
} from "@babel/types";
import type { JSXAttribute, JSXElement, Node } from "@babel/types";

type Match = { index: number; match: string };

type TextSegment = {
  text: string;
  index: number;
};

const parserOptions: ParserOptions = {
  plugins: ["jsx", "typescript"],
  sourceType: "unambiguous",
};

const uiLabelProps = new Set([
  "alt",
  "aria-label",
  "description",
  "dismissLabel",
  "empty",
  "label",
  "placeholder",
  "title",
]);

const uiEmoji =
  /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:[\u{1F3FB}-\u{1F3FF}]|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?))*/gu;

const tacticalEyebrowPattern =
  /^\s*(?:\d{2}[ \t]*(?:\/\/|[—–-])[ \t]*[A-Z][A-Z0-9_-]+|\/\/[ \t]*(?:\d{2}[ \t]*[—–-][ \t]*)?[A-Z][A-Z0-9_-]{2,})/u;

const settledStateLabel =
  /^(?:synced|in sync|active|verified|ready|connected|saved|done|complete|completed|idle|healthy|online|ok|system ready)$/iu;

function parseUiSource(text: string): { node: Node; offset: number } | null {
  try {
    return { node: parse(text, parserOptions), offset: 0 };
  } catch {
    try {
      return {
        node: parseExpression(`<>${text}</>`, parserOptions),
        offset: 2,
      };
    } catch {
      try {
        return {
          node: parse(text, { ...parserOptions, errorRecovery: true }),
          offset: 0,
        };
      } catch {
        return null;
      }
    }
  }
}

function staticLiteralText(node: Node): string | null {
  if (isStringLiteral(node)) {
    return node.value;
  }
  if (isTemplateLiteral(node) && node.expressions.length === 0) {
    return node.quasis.map((quasi) => quasi.value.cooked ?? "").join("");
  }
  return null;
}

function attributeStaticText(attr: JSXAttribute): TextSegment | null {
  if (!attr.value || typeof attr.value.start !== "number") {
    return null;
  }
  if (isStringLiteral(attr.value)) {
    return { text: attr.value.value, index: attr.value.start + 1 };
  }
  if (isJSXExpressionContainer(attr.value)) {
    const literal = staticLiteralText(attr.value.expression);
    if (literal !== null && typeof attr.value.expression.start === "number") {
      return { text: literal, index: attr.value.expression.start + 1 };
    }
  }
  return null;
}

function collectUiTextSegments(
  parsed: { node: Node; offset: number },
  raw: string
): TextSegment[] {
  const segments: TextSegment[] = [];
  const push = (text: string, nodeStart: number) => {
    const index = nodeStart - parsed.offset;
    if (index >= 0 && index <= raw.length) {
      segments.push({ text, index });
    }
  };

  traverseFast(parsed.node, (node) => {
    if (isJSXElement(node) || isJSXFragment(node)) {
      for (const child of node.children) {
        if (isJSXText(child) && typeof child.start === "number") {
          push(child.value, child.start);
        } else if (isJSXExpressionContainer(child)) {
          const literal = staticLiteralText(child.expression);
          if (literal !== null && typeof child.expression.start === "number") {
            push(literal, child.expression.start + 1);
          }
        }
      }
    }
    if (
      isJSXAttribute(node) &&
      isJSXIdentifier(node.name) &&
      uiLabelProps.has(node.name.name)
    ) {
      const segment = attributeStaticText(node);
      if (segment) {
        push(segment.text, segment.index);
      }
    }
  });

  return segments;
}

function hasEnabledLiveAttribute(element: JSXElement): boolean {
  for (const attr of element.openingElement.attributes) {
    if (
      !isJSXAttribute(attr) ||
      !isJSXIdentifier(attr.name, { name: "live" })
    ) {
      continue;
    }
    if (attr.value === null || attr.value === undefined) {
      return true;
    }
    if (
      isJSXExpressionContainer(attr.value) &&
      isBooleanLiteral(attr.value.expression, { value: true })
    ) {
      return true;
    }
  }
  return false;
}

function collectStaticChildText(
  children: JSXElement["children"],
  parts: string[]
): boolean {
  for (const child of children) {
    if (isJSXText(child)) {
      parts.push(child.value);
    } else if (isJSXExpressionContainer(child)) {
      if (child.expression.type === "JSXEmptyExpression") {
        continue;
      }
      const literal = staticLiteralText(child.expression);
      if (literal === null) {
        return false;
      }
      parts.push(literal);
    } else if (isJSXElement(child) || isJSXFragment(child)) {
      if (!collectStaticChildText(child.children, parts)) {
        return false;
      }
    } else {
      return false;
    }
  }
  return true;
}

function badgeLabelText(element: JSXElement): string | null {
  const parts: string[] = [];
  if (!collectStaticChildText(element.children, parts)) {
    return null;
  }
  const text = parts.join(" ").replaceAll(/\s+/gu, " ").trim();
  return text || null;
}

function statusDotLabelText(element: JSXElement): string | null {
  for (const attr of element.openingElement.attributes) {
    if (isJSXAttribute(attr) && isJSXIdentifier(attr.name, { name: "label" })) {
      const segment = attributeStaticText(attr);
      return segment ? segment.text.trim() : null;
    }
  }
  return null;
}

/** Emoji characters in statically identifiable UI text and label props. */
export function uiEmojis(code: string, raw = code): Match[] {
  if (!raw.includes("<")) {
    return [];
  }
  const parsed = parseUiSource(raw);
  if (!parsed) {
    return [];
  }
  const found: Match[] = [];
  for (const segment of collectUiTextSegments(parsed, raw)) {
    for (const hit of segment.text.matchAll(uiEmoji)) {
      found.push({ index: segment.index + hit.index, match: hit[0] });
    }
  }
  return found;
}

/** Decorative numbered or slash-prefixed eyebrows in JSX text and label props. */
export function tacticalEyebrows(code: string, raw = code): Match[] {
  if (!raw.includes("<")) {
    return [];
  }
  const parsed = parseUiSource(raw);
  if (!parsed) {
    return [];
  }
  const found: Match[] = [];
  for (const segment of collectUiTextSegments(parsed, raw)) {
    const hit = tacticalEyebrowPattern.exec(segment.text);
    if (hit) {
      const trimmed = hit[0].trimStart();
      const trimOffset = hit[0].length - trimmed.length;
      found.push({ index: segment.index + trimOffset, match: trimmed });
    }
  }
  return found;
}

/** Pulsing `live` Badges or StatusDots paired with settled state labels. */
export function steadyLiveBadges(code: string, raw = code): Match[] {
  if (!raw.includes("<Badge") && !raw.includes("<StatusDot")) {
    return [];
  }
  const parsed = parseUiSource(raw);
  if (!parsed) {
    return [];
  }
  const found: Match[] = [];
  traverseFast(parsed.node, (node) => {
    if (!isJSXElement(node) || !isJSXIdentifier(node.openingElement.name)) {
      return;
    }
    const { name } = node.openingElement.name;
    if (name !== "Badge" && name !== "StatusDot") {
      return;
    }
    if (!hasEnabledLiveAttribute(node)) {
      return;
    }
    const label =
      name === "StatusDot" ? statusDotLabelText(node) : badgeLabelText(node);
    if (
      label &&
      settledStateLabel.test(label) &&
      typeof node.openingElement.start === "number" &&
      typeof node.openingElement.end === "number"
    ) {
      const start = node.openingElement.start - parsed.offset;
      const end = node.openingElement.end - parsed.offset;
      found.push({
        index: Math.max(0, start),
        match: `${raw.slice(Math.max(0, start), end)} (${label})`,
      });
    }
  });
  return found;
}
