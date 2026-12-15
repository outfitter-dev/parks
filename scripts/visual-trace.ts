/**
 * What moved between two Parks checkouts, and which of it can explain a
 * changed showcase section. Source changes come from comparing the token
 * graph, utilities and component files; the explanation for a section is
 * inferred from the component map unless the capture measured the property.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import {
  componentsAffectedBy,
  componentsInheriting,
} from "../packages/parks/src/rules/catalog";
import type { CatalogEntry } from "../packages/parks/src/rules/catalog";
import { loadParks } from "../packages/parks/src/rules/discover";
import type { Parks } from "../packages/parks/src/rules/discover";
import type {
  TokenGraph,
  TokenSource,
} from "../packages/parks/src/rules/tokens";

type SourceChanges = {
  /** Custom properties whose definitions differ. */
  tokens: string[];
  /** Utilities whose rules differ. */
  utilities: string[];
  /** Component files whose text differs. */
  components: string[];
};

type Cause = { kind: "measured" | "inferred"; text: string };

function definitionsOf(graph: TokenGraph, name: string): string {
  return JSON.stringify(
    (graph.definitions.get(name) ?? []).map((definition) => [
      definition.scope,
      definition.value,
    ])
  );
}

function componentTexts(root: string): Map<string, string> {
  const dir = path.join(root, "packages/parks/src/components");
  return new Map(
    readdirSync(dir)
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => [
        file.replace(/\.tsx$/u, ""),
        readFileSync(path.join(dir, file), "utf8"),
      ])
  );
}

/**
 * Each @utility's body with comments and formatting removed, so a changed
 * declaration value counts and a reformatted one does not.
 */
export function utilityBodies(
  sources: readonly TokenSource[]
): Map<string, string> {
  const bodies = new Map<string, string>();
  for (const { text } of sources) {
    const css = text.replaceAll(/\/\*[\s\S]*?\*\//gu, "");
    for (const match of css.matchAll(/@utility\s+([\w-]+\*?)\s*\{/gu)) {
      let depth = 1;
      let at = match.index + match[0].length;
      const start = at;
      while (at < css.length && depth > 0) {
        if (css[at] === "{") {
          depth += 1;
        } else if (css[at] === "}") {
          depth -= 1;
        }
        at += 1;
      }
      const body = css
        .slice(start, at - 1)
        .replaceAll(/\s+/gu, " ")
        .replaceAll(/\s*([{};:,])\s*/gu, "$1")
        .trim();
      const name = match[1] ?? "";
      bodies.set(name, [bodies.get(name), body].filter(Boolean).join("|"));
    }
  }
  return bodies;
}

/** Loads both checkouts' package sources and lists what differs. */
export function compareSources(
  baseRoot: string,
  headRoot: string
): { base: Parks; head: Parks; changes: SourceChanges } {
  const base = loadParks(path.join(baseRoot, "packages/parks"));
  const head = loadParks(path.join(headRoot, "packages/parks"));
  const names = new Set([
    ...base.graph.definitions.keys(),
    ...head.graph.definitions.keys(),
  ]);
  const tokens = [...names]
    .filter(
      (name) =>
        definitionsOf(base.graph, name) !== definitionsOf(head.graph, name)
    )
    .toSorted();
  const utilityNames = new Set([
    ...base.graph.utilities.keys(),
    ...head.graph.utilities.keys(),
  ]);
  const baseBodies = utilityBodies(base.sources);
  const headBodies = utilityBodies(head.sources);
  const utilities = [...utilityNames]
    .filter((name) => baseBodies.get(name) !== headBodies.get(name))
    .toSorted();
  const before = componentTexts(baseRoot);
  const after = componentTexts(headRoot);
  const components = [...new Set([...before.keys(), ...after.keys()])]
    .filter((name) => before.get(name) !== after.get(name))
    .toSorted();
  return { base, head, changes: { tokens, utilities, components } };
}

/** The catalog component a data-slot belongs to, by the longest name prefix. */
function componentForSlot(
  catalog: readonly CatalogEntry[],
  slot: string
): string | undefined {
  return catalog
    .map((entry) => entry.name)
    .filter((name) => slot === name || slot.startsWith(`${name}-`))
    .toSorted((a, b) => b.length - a.length)[0];
}

/** Long values (stacked shadows) stay readable in a table cell. */
function short(text: string): string {
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
}

/**
 * A slot can render several times with different values, so a value is a
 * set joined by " | ". Report only the members that came and went.
 */
function moved(before: string, after: string): string {
  const old = new Set(before.split(" | "));
  const now = new Set(after.split(" | "));
  const gone = [...old].filter((value) => !now.has(value));
  const came = [...now].filter((value) => !old.has(value));
  if (gone.length === 1 && came.length === 1) {
    const [from = "", to = ""] = [gone[0], came[0]];
    // Stacked shadows share long leading layers: show from where they differ.
    let at = 0;
    while (at < from.length && from[at] === to[at]) {
      at += 1;
    }
    const comma = from.lastIndexOf(", ", at);
    const cut = comma === -1 ? 0 : comma + 2;
    const lead = cut > 0 ? "…" : "";
    return `${short(lead + from.slice(cut))} → ${short(lead + to.slice(cut))}`;
  }
  return [
    ...gone.map((value) => `−${short(value)}`),
    ...came.map((value) => `+${short(value)}`),
  ].join(", ");
}

/**
 * Why a section changed. Measured causes are resolved values the browser
 * used for a slot that differ between the captures, in the same state; the
 * rest are inferred from the components rendered in it.
 */
export function explain(
  parks: Parks,
  changes: SourceChanges,
  slots: readonly string[],
  before: Record<string, Record<string, string>>,
  after: Record<string, Record<string, string>>
): { components: string[]; causes: Cause[] } {
  const causes: Cause[] = [];
  for (const [slot, values] of Object.entries(after)) {
    const old = before[slot];
    if (!old) {
      continue;
    }
    for (const [name, value] of Object.entries(values)) {
      if (old[name] !== value) {
        causes.push({
          kind: "measured",
          text: `${slot} ${name}: ${moved(old[name] ?? "", value)}`,
        });
      }
    }
  }
  const components = [
    ...new Set(
      slots.flatMap((slot) => componentForSlot(parks.catalog, slot) ?? [])
    ),
  ].toSorted();
  const present = new Set(components);
  for (const name of changes.components) {
    if (present.has(name)) {
      causes.push({ kind: "inferred", text: `${name} source changed` });
    }
  }
  const changedFiles = parks.catalog.filter((entry) =>
    changes.components.includes(entry.name)
  );
  for (const entry of componentsInheriting(parks.catalog, changedFiles)) {
    if (present.has(entry.name)) {
      causes.push({
        kind: "inferred",
        text: `${entry.name} renders changed ${entry.through}`,
      });
    }
  }
  for (const entry of parks.catalog.filter((item) => present.has(item.name))) {
    const utilities = entry.utilities.filter((name) =>
      changes.utilities.includes(name)
    );
    if (utilities.length > 0) {
      causes.push({
        kind: "inferred",
        text: `${entry.name} applies changed ${utilities.join(", ")}`,
      });
    }
  }
  for (const utility of changes.utilities) {
    const direct = parks.catalog.filter((entry) =>
      entry.utilities.includes(utility)
    );
    for (const entry of componentsInheriting(parks.catalog, direct)) {
      if (present.has(entry.name) && !present.has(entry.through)) {
        causes.push({
          kind: "inferred",
          text: `${entry.name} inherits changed ${utility} through ${entry.through}`,
        });
      }
    }
  }
  for (const token of changes.tokens) {
    const reached = componentsAffectedBy(parks.catalog, parks.graph, token)
      .map((entry) => entry.name)
      .filter((name) => present.has(name));
    if (reached.length > 0) {
      causes.push({
        kind: "inferred",
        text: `${token} reaches ${reached.join(", ")}`,
      });
    }
  }
  return { components, causes };
}

export type { Cause, SourceChanges };
