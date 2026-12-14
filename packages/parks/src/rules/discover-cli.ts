/**
 * The `parks inspect`, `parks why` and `parks search` commands. Each prints
 * text by default and the same data with `--json`.
 */

import { inspect, loadParks, search, traceLines, why } from "#rules/discover";
import type { TraceContext } from "#rules/tokens";

const usage = `usage:
  parks inspect <component> [--json]
  parks why <token|role|class> [--mode light|dark] [--tone <tone>] [--json]
  parks search <words…> [--json]`;

type Parsed = { json: boolean; words: string[]; context: TraceContext };

function parse(args: readonly string[], command: string): Parsed {
  const parsed: Parsed = { json: false, words: [], context: {} };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (arg === "--json") {
      parsed.json = true;
    } else if (arg === "--mode") {
      const mode = args[index + 1];
      if (mode !== "light" && mode !== "dark") {
        throw new Error("--mode expects light or dark");
      }
      parsed.context.mode = mode;
      index += 1;
    } else if (arg === "--tone") {
      const tone = args[index + 1];
      if (!tone || tone.startsWith("-")) {
        throw new Error("--tone expects a tone name");
      }
      parsed.context.tone = tone;
      index += 1;
    } else if (command === "why" && /^--[a-z][\w-]*$/u.test(arg)) {
      // For why, any other double-dash word is a custom property query,
      // such as --brand, --radius or --color-brand-500.
      parsed.words.push(arg);
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      parsed.words.push(arg);
    }
  }
  return parsed;
}

/** A summary cut to one line, at a word boundary. */
function brief(text: string, max = 140): string {
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

function list(label: string, items: readonly string[]): string {
  return items.length === 0 ? "" : `${label}: ${items.join(", ")}`;
}

function runInspect(parsed: Parsed): number {
  const [query] = parsed.words;
  const parks = loadParks();
  const result = query === undefined ? null : inspect(parks, query);
  if (!result) {
    const names = parks.catalog.map((entry) => entry.name).join(", ");
    console.error(
      `parks inspect: no component named "${query ?? ""}". Components: ${names}`
    );
    return 1;
  }
  if (parsed.json) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }
  const lines = [
    `${result.name}  ${result.import}`,
    brief(result.summary),
    list("exports", result.exports),
    list("built on", [
      ...result.composes.components,
      ...result.composes.primitives.map((name) => `@ui-sdk/react/${name}`),
    ]),
    list(
      "helpers",
      result.composes.helpers.map((name) => `#lib/${name}`)
    ),
    ...Object.entries(result.variants).map(([group, options]) =>
      list(`variant ${group}`, options)
    ),
    list("states", result.states),
    list("colour roles", result.roles),
    list("utilities", result.utilities),
    list("used by", result.usedBy),
    list(
      "guides",
      result.guides.map((guide) => `${guide.file} › ${guide.heading}`)
    ),
    "",
    `Trace a role with: parks why ${result.roles[0] ?? "<role>"}`,
  ];
  console.log(
    lines
      .filter((line, index) => line !== "" || index === lines.length - 2)
      .join("\n")
  );
  return 0;
}

function runWhy(parsed: Parsed): number {
  const [query] = parsed.words;
  const parks = loadParks();
  const result = query === undefined ? null : why(parks, query, parsed.context);
  if (!result) {
    console.error(
      `parks why: "${query ?? ""}" is not a Parks custom property, colour role or role class.`
    );
    return 1;
  }
  if (parsed.json) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }
  const context = [
    result.context.mode ?? "any mode",
    result.context.tone ? `tone ${result.context.tone}` : "no tone",
  ].join(", ");
  console.log(
    [
      `${result.token} (${context})`,
      ...traceLines(result.trace),
      "",
      list("seeds", result.seeds) || "seeds: none (fixed in the stylesheet)",
      `read by ${result.dependents.length} other propert${result.dependents.length === 1 ? "y" : "ies"}; reaches ${result.components.length} component${result.components.length === 1 ? "" : "s"}`,
      list("components", result.components),
      list(
        "inherited by",
        result.inherited.map((entry) => `${entry.name} (via ${entry.through})`)
      ),
      "",
      "The trace is the stylesheet's structure. Colours resolve in a browser; run parks contrast on your compiled CSS to measure them.",
    ].join("\n")
  );
  return 0;
}

function runSearch(parsed: Parsed): number {
  const query = parsed.words.join(" ");
  if (query.trim() === "") {
    console.error(usage);
    return 2;
  }
  const hits = search(loadParks(), query);
  if (parsed.json) {
    console.log(JSON.stringify({ query, hits }, null, 2));
    return hits.length > 0 ? 0 : 1;
  }
  if (hits.length === 0) {
    console.log(
      `parks search: nothing matches "${query}". Try a component name or what the screen needs to do.`
    );
    return 1;
  }
  for (const hit of hits) {
    console.log(
      `${hit.kind === "component" ? "component" : "guide    "}  ${hit.name}\n  ${brief(hit.summary)}`
    );
  }
  return 0;
}

/** Run a discovery command; undefined when the command is not one. */
function discover(
  command: string | undefined,
  args: readonly string[]
): number | undefined {
  const run =
    command === "inspect"
      ? runInspect
      : command === "why"
        ? runWhy
        : command === "search"
          ? runSearch
          : undefined;
  if (!run) {
    return undefined;
  }
  try {
    return run(parse(args, command ?? ""));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(usage);
    return 2;
  }
}

export { discover, usage as discoverUsage };
