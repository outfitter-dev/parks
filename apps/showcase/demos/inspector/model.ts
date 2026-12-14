import { compileTheme, presets } from "@outfitter/parks/lib/theme";
import type { PresetId } from "@outfitter/parks/lib/theme";
/**
 * The inspector's model: which theme is applied, what the person changed,
 * and the token graph that results. Everything here is pure, so the same
 * functions build the edited preview, the comparison and the round trip.
 */
import type { CatalogEntry } from "@outfitter/parks/rules/catalog";
import {
  definitionFor,
  dependentsOf,
  parseTokenGraph,
} from "@outfitter/parks/rules/tokens";
import type {
  TokenGraph,
  TokenSource,
  TraceContext,
} from "@outfitter/parks/rules/tokens";

export type Mode = "light" | "dark";
export const modes: readonly Mode[] = ["light", "dark"];

export type InspectorData = {
  sources: { name: string; text: string }[];
  outfitterTheme: { name: string; text: string };
  catalog: CatalogEntry[];
};

/** Seed name → value. An empty map is "the preset as shipped". */
export type Edits = Readonly<Record<string, string>>;

export const presetIds: readonly PresetId[] = ["outfitter", "linear"];

export function presetLabel(id: PresetId): string {
  return presets[id].label;
}

/** The theme file a preset compiles to. Outfitter's is the shipped file. */
export function themeSource(data: InspectorData, preset: PresetId) {
  return preset === "outfitter"
    ? data.outfitterTheme
    : {
        name: `compileTheme(presets.${preset})`,
        text: compileTheme(presets[preset].values),
      };
}

/** Selector the inspector writes edits under, so they win in both modes. */
export const editScope = ".light, .dark";

export function declarations(values: Edits): string {
  return Object.entries(values)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n");
}

export function editsSource(edits: Edits): TokenSource {
  return {
    name: "your edits",
    text: `${editScope} {\n${declarations(edits)}\n}\n`,
    theme: true,
  };
}

export function buildGraph(
  data: InspectorData,
  preset: PresetId,
  extra: readonly TokenSource[] = []
): TokenGraph {
  return parseTokenGraph([
    ...data.sources,
    { ...themeSource(data, preset), theme: true },
    ...extra,
  ]);
}

/** The value every seed has in a graph: the theme's, then any edit's. */
export function seedValues(graph: TokenGraph): Map<string, string> {
  const values = new Map<string, string>();
  for (const name of graph.seeds) {
    const definition = definitionFor(graph, name, { mode: "light" });
    if (definition) {
      values.set(name, definition.value);
    }
  }
  return values;
}

/**
 * Seeds a preset may leave unset. compileTheme writes them only when the
 * primary follows the brand; "initial" and absent mean the same thing.
 */
export const optionalSeeds = [
  "--primary-seed",
  "--primary-foreground-seed",
  "--primary-hover-seed",
  "--primary-button-hover-seed",
] as const;

/** The preset styles.css applies when an app sets no seeds. */
export const defaultPreset: PresetId = "outfitter";

/** Scopes whose declarations the browser computes once, on the root. */
function rootComputed(scope: string): boolean {
  return scope === ":root" || scope === "@theme" || scope === "@theme static";
}

/**
 * The CSS that applies a set of seeds to one inspector scope. Seeds alone
 * are not enough: a property declared only on :root (such as --brand) is
 * computed there and inherited, so a scope that changes the seeds it reads
 * has to restate it. Properties declared on .light and .dark recompute in
 * the scope by themselves, because the scope carries that class.
 */
export function scopeCss(
  id: string,
  graph: TokenGraph,
  seeds: ReadonlyMap<string, string>,
  mode: Mode
): string {
  // A preset that leaves the optional seeds out still has to clear them here,
  // or the page's own theme would leak into the scope through inheritance.
  const values = new Map<string, string>([
    ...optionalSeeds
      .filter((name) => !seeds.has(name))
      .map((name): [string, string] => [name, "initial"]),
    ...seeds,
  ]);
  const restated = new Map<string, string>();
  for (const seed of values.keys()) {
    for (const name of dependentsOf(graph, seed)) {
      const definition = definitionFor(graph, name, { mode });
      if (definition && !values.has(name) && rootComputed(definition.scope)) {
        restated.set(name, definition.value);
      }
    }
  }
  const body = declarations({
    ...Object.fromEntries(values),
    ...Object.fromEntries(restated),
  });
  return `[data-inspector-scope="${id}"] {\n${body}\n}`;
}

/** Split the inside of a function call on its top-level commas. */
function splitArgs(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (char === "," && depth === 0) {
      parts.push(text.slice(start, at));
      start = at + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim());
}

/** Index of the parenthesis that closes the one at `open`. */
function closing(text: string, open: number): number {
  let depth = 0;
  for (let at = open; at < text.length; at += 1) {
    if (text[at] === "(") {
      depth += 1;
    } else if (text[at] === ")") {
      depth -= 1;
      if (depth === 0) {
        return at;
      }
    }
  }
  return text.length;
}

/**
 * Inline every var() in a value with the definition the trace chose, and
 * pick light-dark() branches for the mode, until only literal values are
 * left. A probe painted with the result shows what the static trace claims;
 * a probe painted with var(--role) shows what the browser did.
 */
export function expand(
  graph: TokenGraph,
  value: string,
  context: TraceContext,
  seen: ReadonlySet<string> = new Set()
): string {
  let out = "";
  let at = 0;
  const pattern = /\b(var|light-dark)\(/gu;
  for (const match of value.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start < at) {
      continue;
    }
    const open = start + match[0].length - 1;
    const end = closing(value, open);
    const args = splitArgs(value.slice(open + 1, end));
    out += value.slice(at, start);
    if (match[1] === "light-dark") {
      const branch = context.mode === "dark" ? args[1] : args[0];
      out += expand(graph, branch ?? "", context, seen);
    } else {
      const name = args[0] ?? "";
      const fallback = args.slice(1).join(", ");
      const definition = seen.has(name)
        ? undefined
        : definitionFor(graph, name, context);
      if (definition && definition.value !== "initial") {
        out += expand(
          graph,
          definition.value,
          context,
          new Set(seen).add(name)
        );
      } else if (fallback === "") {
        out += value.slice(start, end + 1);
      } else {
        out += expand(graph, fallback, context, seen);
      }
    }
    at = end + 1;
  }
  return out + value.slice(at);
}

function effective(
  seeds: ReadonlyMap<string, string>,
  name: string
): string | undefined {
  const value = seeds.get(name);
  return value === "initial" ? undefined : value;
}

/**
 * Seeds whose value differs between a baseline and an edited theme: the
 * smallest override set. A seed the baseline sets and the edit leaves out is
 * cleared with "initial".
 */
export function smallestOverrides(
  baseline: ReadonlyMap<string, string>,
  edited: ReadonlyMap<string, string>
): [string, string][] {
  const names = [...new Set([...edited.keys(), ...baseline.keys()])];
  return names.flatMap((name): [string, string][] => {
    const value = effective(edited, name);
    if (effective(baseline, name) === value) {
      return [];
    }
    return [[name, value ?? "initial"]];
  });
}

/**
 * The override set as CSS to paste after the Parks stylesheet. It is a delta
 * against the Outfitter defaults styles.css ships, so it carries a preset's
 * own seeds as well as any edits.
 */
export function exportCss(overrides: readonly [string, string][]): string {
  if (overrides.length === 0) {
    return "/* No seeds differ from the Outfitter defaults. */\n";
  }
  return `/* Paste after @outfitter/parks/styles.css. This is a delta against the
   Outfitter defaults that stylesheet ships, so it needs nothing else.
   .light and .dark are listed because Parks restates mode-derived roles
   on them. */
:root,
.light,
.dark {
${declarations(Object.fromEntries(overrides))}
}
`;
}
