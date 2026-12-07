/**
 * Finds class clusters that more than one Parks component spells out by hand.
 *
 * A long run of the same classes in two component files is usually one
 * affordance built twice: a popup surface, a field box, a footer bar. Those
 * drift, because a fix lands in one copy. This reads every class string under
 * `packages/parks/src/components` and `src/lib`, intersects each pair from
 * different files, and reports the shared sets of `MIN_SHARED` classes or more.
 *
 * It reports by default. `--strict` fails when a cluster is not listed in
 * `ACCEPTED` below, where each entry says why the repeat is deliberate.
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const SRC = path.join(import.meta.dirname, "../packages/parks/src");
const MIN_SHARED = 10;

/** Repeats that are deliberate, keyed by the sorted pair of files. */
const ACCEPTED: Readonly<Record<string, string>> = {
  "accordion.tsx + segment.ts":
    "Both triggers are borderless controls with a focus ring; they share no shape, size or state.",
  "badge.tsx + button.tsx":
    "Badge and Button are both inline, centred, trimmed labels; their sizes, tones and states are separate tables.",
  "badge.tsx + segment.ts": "Inline centred label, as with Badge and Button.",
  "button.tsx + segment.ts":
    "A segment is sized and laid out like a Button but is a tab or toggle with its own active state. A shared control base is the next step if a third control joins them.",
  "card.tsx + item.tsx":
    "CardTitle and ItemTitle both take a link or button child and stretch it over the surface; the header lib owns the text, not the hit area.",
  "checkbox.tsx + radio-group.tsx":
    "Both are a choice-box with the same hit area and Field-label focus handoff; they differ in shape and indicator.",
  "checkbox.tsx + switch.tsx":
    "Same hit area and Field-label focus handoff as a choice, on a different track.",
  "input.tsx + textarea.tsx":
    "Both are a field-box with the same text, placeholder and disabled states; Input adds sizes and file styles.",
  "radio-group.tsx + switch.tsx":
    "Same hit area and Field-label focus handoff as a choice, on a different track.",
};

interface ClassString {
  readonly file: string;
  readonly line: number;
  readonly classes: ReadonlySet<string>;
}

interface Cluster {
  readonly classes: readonly string[];
  readonly places: readonly string[];
  readonly files: readonly string[];
}

const classToken = /^[a-z*[\]@-][\w\-[\]:/=*>&.()!,%#@+]*$/u;

function classStrings(dir: string): ClassString[] {
  const found: ClassString[] = [];
  for (const name of readdirSync(dir).toSorted()) {
    if (!/\.tsx?$/u.test(name)) {
      continue;
    }
    const source = readFileSync(path.join(dir, name), "utf-8");
    for (const match of source.matchAll(/["`]([^"`\n]{30,})["`]/gu)) {
      const classes = new Set(
        (match[1] ?? "").split(/\s+/u).filter((token) => classToken.test(token))
      );
      if (classes.size >= MIN_SHARED) {
        found.push({
          classes,
          file: name,
          line: source.slice(0, match.index).split("\n").length,
        });
      }
    }
  }
  return found;
}

function shared(a: ReadonlySet<string>, b: ReadonlySet<string>): string[] {
  return [...a].filter((token) => b.has(token)).toSorted();
}

/** The largest shared set for each pair of files. */
function clusters(strings: readonly ClassString[]): Cluster[] {
  const byPair = new Map<string, Cluster>();
  for (const [index, a] of strings.entries()) {
    for (const b of strings.slice(index + 1)) {
      if (a.file === b.file) {
        continue;
      }
      const classes = shared(a.classes, b.classes);
      const files = [a.file, b.file].toSorted();
      const key = files.join(" + ");
      if (
        classes.length >= MIN_SHARED &&
        classes.length > (byPair.get(key)?.classes.length ?? 0)
      ) {
        byPair.set(key, {
          classes,
          files,
          places: [`${a.file}:${a.line}`, `${b.file}:${b.line}`].toSorted(),
        });
      }
    }
  }
  return [...byPair.values()].toSorted(
    (a, b) => b.classes.length - a.classes.length
  );
}

const found = clusters([
  ...classStrings(path.join(SRC, "components")),
  ...classStrings(path.join(SRC, "lib")),
]);
const open = found.filter(
  (cluster) => ACCEPTED[cluster.files.join(" + ")] === undefined
);

for (const cluster of found) {
  const reason = ACCEPTED[cluster.files.join(" + ")];
  console.log(
    `${reason === undefined ? "REPEATED" : "accepted"}  ${cluster.classes.length} classes  ${cluster.places.join("  ")}`
  );
  console.log(`    ${cluster.classes.join(" ")}`);
  if (reason !== undefined) {
    console.log(`    why: ${reason}`);
  }
}
console.log(
  `Assemblies: ${found.length} repeated clusters of ${MIN_SHARED}+ classes, ${open.length} not accepted`
);

if (process.argv.includes("--strict") && open.length > 0) {
  console.error(
    "Move each repeated cluster into a shared utility or lib helper, or add it to ACCEPTED with the reason."
  );
  process.exit(1);
}
