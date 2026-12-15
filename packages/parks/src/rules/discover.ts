/**
 * Discovery for people and coding agents: `parks inspect`, `parks why` and
 * `parks search`. Everything is read from the files the package ships (the
 * stylesheets, component source and the version-matched guides), so the
 * answers match the installed version and nothing is maintained twice.
 *
 * Experimental: the commands and their JSON may change between minor releases.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  classUse,
  componentsAffectedBy,
  componentsInheriting,
  readCatalog,
} from "#rules/catalog";
import type { CatalogEntry } from "#rules/catalog";
import {
  dependentsOf,
  parseTokenGraph,
  seedsOf,
  traceToken,
} from "#rules/tokens";
import type {
  TokenGraph,
  TokenSource,
  TokenTrace,
  TraceContext,
} from "#rules/tokens";

type DocSection = { file: string; heading: string; text: string };

type Parks = {
  root: string;
  /** The stylesheets the graph was parsed from, in order; the theme last. */
  sources: TokenSource[];
  graph: TokenGraph;
  catalog: CatalogEntry[];
  summaries: Map<string, string>;
  /** Every block and line comment in each component file, for search. */
  notes: Map<string, string>;
  docs: DocSection[];
};

/** The package root: two levels above src/rules or dist/rules. */
function packageRoot(): string {
  return path.resolve(import.meta.dirname, "../..");
}

/** The first sentence of the file's first block comment. */
function summaryOf(text: string): string {
  const comment = /\/\*\*?([\s\S]*?)\*\//u.exec(text)?.[1] ?? "";
  const prose = comment
    .split("\n")
    .map((line) => line.replace(/^\s*\*\s?/u, "").trim())
    .join(" ")
    .trim();
  return /^.*?(?:\.(?=\s|$)|$)/u.exec(prose)?.[0]?.trim() ?? "";
}

/** The prose of every comment in a source file. */
function commentsOf(text: string): string {
  const blocks = text.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu) ?? [];
  return blocks.join(" ");
}

function docSections(file: string, text: string): DocSection[] {
  const sections: DocSection[] = [];
  let heading = "";
  let lines: string[] = [];
  const flush = () => {
    if (heading !== "") {
      sections.push({ file, heading, text: lines.join("\n").trim() });
    }
  };
  for (const line of text.split("\n")) {
    const match = /^#{2,3}\s+(.*)$/u.exec(line);
    if (match?.[1] === undefined) {
      lines.push(line);
      continue;
    }
    flush();
    heading = match[1];
    lines = [];
  }
  flush();
  return sections;
}

function loadParks(root: string = packageRoot()): Parks {
  const read = (file: string) => readFileSync(path.join(root, file), "utf8");
  // globals.css first pulls in its own local stylesheets (the palette and
  // extra utilities), in order; package imports such as tailwindcss are not
  // Parks source.
  const globals = read("src/styles/globals.css");
  const imports = globals.replaceAll(/\/\*[\s\S]*?\*\//gu, "");
  const local = [...imports.matchAll(/@import\s+["']\.\/([^"']+)["']/gu)]
    .map((match) => `src/styles/${match[1] ?? ""}`)
    .filter((file) => existsSync(path.join(root, file)));
  const sources: TokenSource[] = [
    ...local.map((file) => ({ name: file, text: read(file) })),
    { name: "src/styles/globals.css", text: globals },
    {
      name: "src/themes/outfitter.css",
      text: read("src/themes/outfitter.css"),
      theme: true,
    },
  ];
  const graph = parseTokenGraph(sources);
  const readFiles = (dir: string, extension: string) =>
    readdirSync(path.join(root, dir))
      .filter((file) => file.endsWith(extension))
      .map((file) => ({
        path: `${dir}/${file}`,
        text: read(`${dir}/${file}`),
      }));
  const files = readFiles("src/components", ".tsx");
  // Visual comparisons can load a checkout from before src/internal existed.
  const helpers = ["src/lib", "src/internal"].flatMap((dir) =>
    existsSync(path.join(root, dir)) ? readFiles(dir, ".ts") : []
  );
  const catalog = readCatalog(files, graph, helpers);
  const summaries = new Map(
    files.map((file) => [file.path, summaryOf(file.text)])
  );
  const notes = new Map(
    files.map((file) => [file.path, commentsOf(file.text)])
  );
  // The packed package carries the guides under docs/; in the Parks
  // repository they live at the repository root.
  const guide = (file: string) =>
    [path.join(root, file), path.join(root, "../..", file)].find((candidate) =>
      existsSync(candidate)
    );
  const docs = ["docs/ui.md", "docs/authoring.md"].flatMap((file) => {
    const found = guide(file);
    return found ? docSections(file, readFileSync(found, "utf8")) : [];
  });
  return { root, sources, graph, catalog, summaries, notes, docs };
}

function findComponent(parks: Parks, query: string): CatalogEntry | undefined {
  const wanted = query.toLowerCase().replaceAll(/\s+/gu, "-");
  return (
    parks.catalog.find((entry) => entry.name === wanted) ??
    parks.catalog.find((entry) =>
      entry.exports.some((name) => name.toLowerCase() === query.toLowerCase())
    )
  );
}

/** Guides that mention any of a component's exports by name. */
function mentions(entry: CatalogEntry, text: string): boolean {
  return entry.exports
    .filter((name) => /^[A-Z]/u.test(name))
    .some((name) => new RegExp(`\\b${name}\\b`, "u").test(text));
}

function guidesFor(
  parks: Parks,
  entry: CatalogEntry
): { file: string; heading: string }[] {
  return parks.docs
    .filter((section) => mentions(entry, section.text))
    .map(({ file, heading }) => ({ file, heading }));
}

function inspect(parks: Parks, query: string) {
  const entry = findComponent(parks, query);
  if (!entry) {
    return null;
  }
  const states = [
    ...new Set(entry.classes.flatMap((use) => use.states)),
  ].toSorted();
  return {
    name: entry.name,
    import: `@outfitter/parks/components/${entry.name}`,
    summary: parks.summaries.get(entry.path) ?? "",
    exports: entry.exports,
    composes: {
      components: entry.components,
      helpers: entry.helpers,
      primitives: entry.primitives,
    },
    variants: entry.variants,
    states,
    roles: entry.roles,
    utilities: entry.utilities,
    usedBy: parks.catalog
      .filter((other) => other.components.includes(entry.name))
      .map((other) => other.name),
    guides: guidesFor(parks, entry),
  };
}

/** Accepts a custom property, a colour role name or a class such as `hover:bg-tone`. */
function tokenFor(parks: Parks, query: string): string | undefined {
  if (query.startsWith("--")) {
    return parks.graph.definitions.has(query) ? query : undefined;
  }
  const role = `--color-${query}`;
  if (parks.graph.definitions.has(role)) {
    return role;
  }
  if (parks.graph.definitions.has(`--${query}`)) {
    return `--${query}`;
  }
  return classUse(query, parks.graph)?.token;
}

function why(parks: Parks, query: string, context: TraceContext) {
  const token = tokenFor(parks, query);
  if (token === undefined) {
    return null;
  }
  const trace = traceToken(parks.graph, token, context);
  const direct = componentsAffectedBy(parks.catalog, parks.graph, token);
  return {
    token,
    context,
    seed: parks.graph.seeds.has(token),
    trace,
    seeds: seedsOf(trace),
    dependents: dependentsOf(parks.graph, token),
    components: direct.map((entry) => entry.name),
    /** Components that render one of those, and so change with them. */
    inherited: componentsInheriting(parks.catalog, direct),
  };
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/u)
    .filter((word) => word.length > 2);
}

/** Words too common in the sources to tell one result from another. */
const stopWords = new Set(
  "and any are but can for from has its not one that the this use with".split(
    " "
  )
);

function stem(word: string): string {
  return word.length > 4 ? word.replace(/(?:es|s)$/u, "") : word;
}

function terms(text: string): string[] {
  return words(text)
    .filter((word) => !stopWords.has(word))
    .map(stem);
}

/**
 * Rank components and guide sections for a task description. Each query
 * word counts by how rare it is across all documents (inverse document
 * frequency), so a word every file contains adds almost nothing. A component
 * matches on its name, exports and comments.
 */
function search(parks: Parks, query: string, limit = 8) {
  const documents = [
    ...parks.catalog.map((entry) => ({
      kind: "component" as const,
      name: entry.name,
      summary: parks.summaries.get(entry.path) ?? "",
      bag: new Set(
        terms(
          `${entry.name.replaceAll("-", " ")} ${entry.exports.join(" ").replaceAll(/([a-z])([A-Z])/gu, "$1 $2")} ${parks.notes.get(entry.path) ?? ""}`
        )
      ),
      title: new Set(terms(entry.name.replaceAll("-", " "))),
      text: "",
    })),
    ...parks.docs.map((section) => ({
      kind: "guide" as const,
      name: `${section.file}#${section.heading}`,
      summary:
        section.text
          .split("\n")
          .find((line) => line.trim() !== "")
          ?.slice(0, 160) ?? "",
      bag: new Set(terms(`${section.heading} ${section.text}`)),
      title: new Set(terms(section.heading)),
      text: section.text,
    })),
  ];
  const wanted = [...new Set(terms(query))];
  const weight = new Map(
    wanted.map((term) => {
      const found = documents.filter((doc) => doc.bag.has(term)).length;
      return [term, Math.log((documents.length + 1) / (found + 1))];
    })
  );
  const scored = documents.map(({ kind, name, summary, bag, title, text }) => ({
    kind,
    name,
    summary,
    text,
    score: wanted.reduce(
      (total, term) =>
        total +
        (bag.has(term) ? (weight.get(term) ?? 0) : 0) *
          (title.has(term) ? 2 : 1),
      0
    ),
  }));
  // A guide section that matches lends half its score to the components it
  // names, so a component with no comments is still found through its guide.
  const lent = new Map<string, number>();
  for (const hit of scored) {
    if (hit.kind !== "guide" || hit.score === 0) {
      continue;
    }
    for (const entry of parks.catalog) {
      if (mentions(entry, hit.text)) {
        lent.set(entry.name, (lent.get(entry.name) ?? 0) + hit.score / 2);
      }
    }
  }
  return scored
    .map(({ kind, name, summary, score }) => ({
      kind,
      name,
      summary,
      score: score + (kind === "component" ? (lent.get(name) ?? 0) : 0),
    }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((hit) => ({ ...hit, score: Math.round(hit.score * 100) / 100 }));
}

function traceLines(node: TokenTrace, depth = 0): string[] {
  const pad = "  ".repeat(depth);
  const where = node.definition
    ? `  ${node.definition.scope}  ${node.definition.source}:${node.definition.line}`
    : "  (not declared by Parks)";
  const value = node.definition ? `\n${pad}    ${node.definition.value}` : "";
  const flags = `${node.seed ? "  [seed]" : ""}${node.cycle ? "  [cycle]" : ""}`;
  return [
    `${pad}${node.name}${flags}${node.cycle ? "" : where}${node.cycle ? "" : value}`,
    ...node.refs.flatMap((ref) => traceLines(ref, depth + 1)),
  ];
}

export { inspect, loadParks, search, summaryOf, traceLines, why };
export type { DocSection, Parks };
