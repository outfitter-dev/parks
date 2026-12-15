/**
 * The Parks component map, read from the shipped component source.
 *
 * For each component file: what it exports, which Parks helpers and
 * components it builds on, the variants its `cva` tables declare, and the
 * colour roles and shared utilities its classes use. With the token graph
 * (#rules/tokens) this answers "where does Button's solid fill come from?"
 * and "which components move if this role changes?".
 *
 * The map reads component literals and the shared class constants they
 * import. Classes passed in by a caller are outside its scope.
 *
 * Experimental: the shape may change between minor releases.
 *
 * @example
 * const catalog = readCatalog(files, graph, helpers);
 * catalog.find((entry) => entry.name === "button")?.roles;
 */

import { catalogHelpers } from "#rules/catalog-helpers";
import { dependentsOf } from "#rules/tokens";
import type { TokenGraph } from "#rules/tokens";

type CatalogFile = { path: string; text: string };

type ClassUse = {
  /** The class as written, with its variants: `hover:bg-tone-solid-hover`. */
  className: string;
  /** The state variants in front of it: `["hover"]`. */
  states: string[];
  /** The custom property the class reads, when it is a colour role. */
  token?: string;
  /** The Parks utility it names, when it is one. */
  utility?: string;
};

type CatalogEntry = {
  /** The file name without its extension: `button`, `dropdown-menu`. */
  name: string;
  path: string;
  exports: string[];
  /** Parks components it imports. */
  components: string[];
  /** Parks helpers it imports from #lib. */
  helpers: string[];
  /** UI SDK primitives it renders. */
  primitives: string[];
  /** Variant groups from cva tables: `{ variant: ["solid", "tint", …] }`. */
  variants: Record<string, string[]>;
  /** Colour roles, as custom properties, its classes read. */
  roles: string[];
  /** Parks utilities its classes apply. */
  utilities: string[];
  classes: ClassUse[];
};

// One string, so the gradient prefix (from-*) never reads as an import specifier.
const colourPrefixes =
  "bg text border border-x border-y border-t border-r border-b border-l border-s border-e ring ring-offset inset-ring outline fill stroke from via to decoration divide placeholder caret accent shadow".split(
    " "
  );

/** Split a class into its variants and base, keeping brackets intact. */
function splitVariants(className: string): { states: string[]; base: string } {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let at = 0; at < className.length; at += 1) {
    const char = className[at];
    if (char === "[" || char === "(") {
      depth += 1;
    } else if (char === "]" || char === ")") {
      depth -= 1;
    } else if (char === ":" && depth === 0) {
      parts.push(className.slice(start, at));
      start = at + 1;
    }
  }
  const base = className.slice(start).replace(/^!/u, "").replace(/!$/u, "");
  return { states: parts, base };
}

/** The colour role or utility a single class reads, if any. */
function classUse(className: string, graph: TokenGraph): ClassUse | undefined {
  const { states, base } = splitVariants(className);
  if (graph.utilities.has(base)) {
    return { className, states, utility: base };
  }
  // A functional utility such as scroll-fade-* takes a value after its stem.
  const functional = [...graph.utilities.keys()]
    .filter((name) => name.endsWith("*") && base.startsWith(name.slice(0, -1)))
    .toSorted((a, b) => b.length - a.length)[0];
  if (functional !== undefined) {
    return { className, states, utility: functional };
  }
  const plain = base.replace(/\/[\w.[\]-]+$/u, "");
  for (const prefix of colourPrefixes) {
    if (!plain.startsWith(`${prefix}-`)) {
      continue;
    }
    const role = plain.slice(prefix.length + 1);
    const token = `--color-${role}`;
    if (graph.definitions.has(token)) {
      return { className, states, token };
    }
  }
  return undefined;
}

const stringLiteral = /"([^"\n]*)"|`([^`]*)`|'([^'\n]*)'/gu;

function classesIn(
  text: string,
  graph: TokenGraph,
  helpers: string[]
): ClassUse[] {
  const uses = new Map<string, ClassUse>();
  const literals = [...text.matchAll(stringLiteral)].map((match) =>
    (match[1] ?? match[2] ?? match[3] ?? "").replaceAll(/\$\{[^}]*\}/gu, " ")
  );
  for (const body of [...literals, ...helpers]) {
    for (const word of body.split(/\s+/u)) {
      if (word === "" || uses.has(word)) {
        continue;
      }
      const use = classUse(word, graph);
      if (use) {
        uses.set(word, use);
      }
    }
  }
  return [...uses.values()];
}

function importsFrom(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]]
  );
}

/**
 * Parks components a file imports as values. A type import renders
 * nothing, whether the whole statement or every name in it is a type.
 */
function componentImports(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(
    /^[ \t]*import\s+([^;]*?)\s*from\s+["']#components\/([\w-]+)["']/gmu
  )) {
    const clause = (match[1] ?? "").trim();
    const specifiers = /^\{([^}]*)\}$/u
      .exec(clause)?.[1]
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const typeOnly =
      clause.startsWith("type ") ||
      (specifiers !== undefined &&
        specifiers.every((part) => part.startsWith("type ")));
    if (match[2] && !typeOnly) {
      names.add(match[2]);
    }
  }
  return [...names];
}

function exportsOf(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(
    /^[ \t]*export\s+(?:function|const|class)\s+(\w+)/gmu
  )) {
    if (match[1]) {
      names.add(match[1]);
    }
  }
  for (const match of text.matchAll(/^[ \t]*export\s*\{([^}]*)\}/gmu)) {
    for (const part of (match[1] ?? "").split(",")) {
      const name = part
        .trim()
        .split(/\s+as\s+/u)
        .at(-1)
        ?.trim();
      if (name) {
        names.add(name);
      }
    }
  }
  return [...names];
}

/** The body of the brace block that starts at `open`. */
function block(text: string, open: number): string {
  let depth = 0;
  for (let at = open; at < text.length; at += 1) {
    if (text[at] === "{") {
      depth += 1;
    } else if (text[at] === "}") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(open + 1, at);
      }
    }
  }
  return "";
}

/** Top-level keys of an object literal body. */
function keysOf(body: string): string[] {
  const keys: string[] = [];
  let depth = 0;
  for (const match of body.matchAll(
    /[{}()[\]]|(?:^|[,\n])\s*"?([\w-]+)"?\s*:/gu
  )) {
    const token = match[0];
    if (token === "{" || token === "(" || token === "[") {
      depth += 1;
    } else if (token === "}" || token === ")" || token === "]") {
      depth -= 1;
    } else if (depth === 0 && match[1]) {
      keys.push(match[1]);
    }
  }
  return keys;
}

function variantsOf(text: string): Record<string, string[]> {
  const variants: Record<string, string[]> = {};
  for (const match of text.matchAll(/\bvariants:\s*\{/gu)) {
    const body = block(text, (match.index ?? 0) + match[0].length - 1);
    for (const group of keysOf(body)) {
      const start = body.search(
        new RegExp(`(?:^|[,\\n])\\s*"?${group}"?\\s*:\\s*\\{`, "u")
      );
      if (start === -1) {
        continue;
      }
      const open = body.indexOf("{", start);
      const options = keysOf(block(body, open));
      variants[group] = [...new Set([...(variants[group] ?? []), ...options])];
    }
  }
  return variants;
}

function nameOf(file: string): string {
  return (file.split("/").at(-1) ?? file).replace(/\.[jt]sx?$/u, "");
}

/** Read every component file into a catalog entry. */
function readCatalog(
  files: readonly CatalogFile[],
  graph: TokenGraph,
  helpers: readonly CatalogFile[] = []
): CatalogEntry[] {
  const resolve = catalogHelpers(
    new Map(
      helpers.map((file) => {
        const prefix = file.path.includes("internal/") ? "#internal/" : "#lib/";
        return [`${prefix}${nameOf(file.path)}`, file.text];
      })
    )
  );
  return files
    .map((file) => {
      const shared = resolve(file.text);
      const classes = classesIn(file.text, graph, shared.strings);
      const utilities = [
        ...new Set(
          classes.flatMap((use) => (use.utility ? [use.utility] : []))
        ),
      ];
      const viaUtilities = utilities.flatMap((name) =>
        (graph.utilities.get(name)?.applies ?? []).flatMap(
          (applied) => classUse(applied, graph)?.token ?? []
        )
      );
      const roles = [
        ...new Set([
          ...classes.flatMap((use) => (use.token ? [use.token] : [])),
          ...viaUtilities,
        ]),
      ].toSorted();
      return {
        name: nameOf(file.path),
        path: file.path,
        exports: exportsOf(file.text),
        components: componentImports(file.text),
        helpers: shared.names,
        primitives: [
          ...new Set(
            importsFrom(file.text, /from\s+"@ui-sdk\/react\/([\w-]+)"/gu)
          ),
        ],
        variants: variantsOf(file.text),
        roles,
        utilities: utilities.toSorted(),
        classes,
      };
    })
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

/**
 * Components whose classes read a property directly: through a role, or
 * through a utility whose rules read it or a role that depends on it.
 */
function componentsAffectedBy(
  catalog: readonly CatalogEntry[],
  graph: TokenGraph,
  name: string
): CatalogEntry[] {
  const moved = new Set([name, ...dependentsOf(graph, name)]);
  return catalog.filter(
    (entry) =>
      entry.roles.some((role) => moved.has(role)) ||
      entry.utilities.some((utility) =>
        (graph.utilities.get(utility)?.refs ?? []).some((ref) => moved.has(ref))
      )
  );
}

/**
 * Components that render an affected component, following value imports
 * outward. Each names the component it inherits the change through.
 */
function componentsInheriting(
  catalog: readonly CatalogEntry[],
  direct: readonly CatalogEntry[]
): { name: string; through: string }[] {
  const reached = new Map<string, string>();
  const seen = new Set(direct.map((entry) => entry.name));
  let frontier = new Set(seen);
  while (frontier.size > 0) {
    const current = frontier;
    const next = new Set<string>();
    for (const entry of catalog) {
      const via = entry.components.find((name) => current.has(name));
      if (via !== undefined && !seen.has(entry.name)) {
        seen.add(entry.name);
        reached.set(entry.name, via);
        next.add(entry.name);
      }
    }
    frontier = next;
  }
  return [...reached]
    .map(([name, through]) => ({ name, through }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

export {
  classUse,
  componentsAffectedBy,
  componentsInheriting,
  readCatalog,
  splitVariants,
};
export type { CatalogEntry, CatalogFile, ClassUse };
