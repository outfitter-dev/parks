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

const REPO = path.join(import.meta.dirname, "..");
const SRC = path.join(REPO, "packages/parks/src");
const SHOWCASE = path.join(REPO, "apps/showcase");
const MIN_SHARED = 10;
const SKIP_DIRS = new Set(["node_modules", ".next", "out", "reui"]);

/** Deliberate repeats, keyed by the sorted pair and exact documented overlap. */
const ACCEPTED: Readonly<
  Record<string, { readonly classes: string; readonly reason: string }>
> = {
  "accordion.tsx + segment.ts": {
    classes:
      "aria-disabled:opacity-50 aria-disabled:pointer-events-none border border-transparent flex-1 focus-visible:focus-ring font-medium outline-none relative transition-all",
    reason:
      "Both triggers are borderless controls with a focus ring; they share no shape, size or state.",
  },
  "badge.tsx + button.tsx": {
    classes:
      "border border-transparent focus-visible:focus-ring font-medium inline-flex items-center justify-center shrink-0 text-trim transition-all whitespace-nowrap",
    reason:
      "Badge and Button are both inline, centred, trimmed labels; their sizes, tones and states are separate tables.",
  },
  "badge.tsx + segment.ts": {
    classes:
      "border border-transparent focus-visible:focus-ring font-medium inline-flex items-center justify-center relative transition-all whitespace-nowrap",
    reason: "Inline centred label, as with Badge and Button.",
  },
  "button.tsx + segment.ts": {
    classes:
      "[&_svg]:pointer-events-none [&_svg]:shrink-0 border border-transparent disabled:opacity-50 disabled:pointer-events-none focus-visible:focus-ring font-medium inline-flex items-center justify-center outline-none text-(length:--size-text) transition-all whitespace-nowrap",
    reason:
      "A segment is sized and laid out like a Button but is a tab or toggle with its own active state. A shared control base is the next step if a third control joins them.",
  },
  "card.tsx + item.tsx": {
    classes:
      "[a]:cursor-pointer [a]:hover:underline data-stretch:after:absolute data-stretch:after:inset-0 data-stretch:after:rounded-[inherit] data-stretch:focus-visible:outline-none disabled:opacity-50 enabled:cursor-pointer enabled:hover:underline focus-visible:focus-outline outline-focus-ring rounded-xs text-inherit underline-offset-4",
    reason:
      "CardTitle and ItemTitle both take a link or button child and stretch it over the surface; the header lib owns the text, not the hit area.",
  },
  "checkbox.tsx + radio-group.tsx": {
    classes:
      "after:-inset-x-3 after:-inset-y-2 after:absolute aria-invalid:aria-checked:border-selection aria-invalid:invalid-ring choice-box data-checked:choice-on disabled:cursor-not-allowed disabled:opacity-50 flex focus-visible:focus-ring group-has-[:focus-visible]/field-label:data-checked:border-selection group-has-[:focus-visible]/field-label:focus-visible:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input outline-none peer relative",
    reason:
      "Both are a choice-box with the same hit area and Field-label focus handoff; they differ in shape and indicator.",
  },
  "checkbox.tsx + switch.tsx": {
    classes:
      "after:-inset-x-3 after:-inset-y-2 after:absolute aria-invalid:invalid-ring focus-visible:focus-ring group-has-[:focus-visible]/field-label:focus-visible:ring-0 items-center outline-none peer relative",
    reason:
      "Same hit area and Field-label focus handoff as a choice, on a different track.",
  },
  "input.tsx + textarea.tsx": {
    classes:
      "aria-invalid:invalid-ring disabled:bg-field-disabled disabled:cursor-not-allowed disabled:opacity-50 field-box focus-visible:focus-ring placeholder:text-muted-foreground px-2.5 text-base w-full",
    reason:
      "Both are a field-box with the same text, placeholder and disabled states; Input adds sizes and file styles.",
  },
  "radio-group.tsx + switch.tsx": {
    classes:
      "after:-inset-x-3 after:-inset-y-2 after:absolute aria-invalid:invalid-ring focus-visible:focus-ring group-has-[:focus-visible]/field-label:focus-visible:ring-0 outline-none peer relative rounded-full",
    reason:
      "Same hit area and Field-label focus handoff as a choice, on a different track.",
  },
};

export interface ClassString {
  readonly file: string;
  readonly line: number;
  readonly classes: ReadonlySet<string>;
}

export interface Cluster {
  readonly classes: readonly string[];
  readonly places: readonly string[];
  readonly files: readonly string[];
}

const classToken = /^[a-z*[\]@-][\w\-[\]:/=*>&.()!,%#@+]*$/u;

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).toSorted(
    (a, b) => a.name.localeCompare(b.name)
  )) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...sourceFiles(full));
    } else if (/\.tsx?$/u.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

function displayName(file: string): string {
  const rel = path.relative(REPO, file);
  if (rel.startsWith("packages/parks/src/")) {
    return path.basename(file);
  }
  return rel.replace(/^apps\/showcase\//u, "showcase/");
}

function classStrings(dir: string): ClassString[] {
  const found: ClassString[] = [];
  for (const file of sourceFiles(dir)) {
    const name = displayName(file);
    const source = readFileSync(file, "utf-8");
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

/** Every distinct maximal shared set for each pair of files. */
export function clusters(strings: readonly ClassString[]): Cluster[] {
  const byPair = new Map<
    string,
    {
      readonly classes: readonly string[];
      readonly files: readonly string[];
      readonly places: Set<string>;
    }[]
  >();
  for (const [index, a] of strings.entries()) {
    for (const b of strings.slice(index + 1)) {
      if (a.file === b.file) {
        continue;
      }
      const classes = shared(a.classes, b.classes);
      const files = [a.file, b.file].toSorted();
      const key = files.join(" + ");
      if (classes.length < MIN_SHARED) {
        continue;
      }
      const candidates = byPair.get(key) ?? [];
      const existing = candidates.find(
        (candidate) => candidate.classes.join(" ") === classes.join(" ")
      );
      const places = [`${a.file}:${a.line}`, `${b.file}:${b.line}`];
      if (existing === undefined) {
        candidates.push({ classes, files, places: new Set(places) });
        byPair.set(key, candidates);
      } else {
        for (const place of places) {
          existing.places.add(place);
        }
      }
    }
  }
  return [...byPair.values()]
    .flatMap((candidates) =>
      candidates
        .filter(
          (candidate) =>
            !candidates.some(
              (other) =>
                other.classes.length > candidate.classes.length &&
                candidate.classes.every((name) => other.classes.includes(name))
            )
        )
        .map((candidate) => ({
          classes: candidate.classes,
          files: candidate.files,
          places: [...candidate.places].toSorted(),
        }))
    )
    .toSorted((a, b) => b.classes.length - a.classes.length);
}

export function acceptedReason(cluster: Cluster): string | undefined {
  const accepted = ACCEPTED[cluster.files.join(" + ")];
  return accepted?.classes === cluster.classes.join(" ")
    ? accepted.reason
    : undefined;
}

/**
 * Raw `<button>`, `<input>` or `<a>` elements in showcase demos that are
 * deliberate (not wrapped in a Parks primitive via `render={...}`), keyed by
 * `file:tag`.
 */
const ACCEPTED_RAW_CONTROLS: Readonly<Record<string, string>> = {
  "showcase/demos/compositions.tsx:button":
    "AskProgress renders a clickable segmented progress strip; Progress is non-interactive.",
  "showcase/demos/content.tsx:a":
    "Inline anchor inside a Prose paragraph demonstrating link styling.",
  "showcase/demos/surfaces/blog.tsx:a":
    "Editorial post index wraps multi-column cover/date/dek layouts in full-block links.",
  "showcase/demos/surfaces/docs.tsx:a":
    "On-this-page table-of-contents rail uses a left border track rather than NavItem pill fills.",
};

interface RawControl {
  readonly file: string;
  readonly line: number;
  readonly tag: "a" | "button" | "input";
}

function rawControls(dir: string): RawControl[] {
  const found: RawControl[] = [];
  for (const file of sourceFiles(dir)) {
    const name = displayName(file);
    const source = readFileSync(file, "utf-8");
    for (const match of source.matchAll(/<(button|input|a)\b/gu)) {
      const raw = match[1];
      if (raw !== "a" && raw !== "button" && raw !== "input") {
        continue;
      }
      const tag = raw;
      const before = source.slice(Math.max(0, match.index - 40), match.index);
      // Skip JSX comments/docstrings and Parks `render={<a />}` / `render={<button />}` overrides.
      if (/render=\{\s*$/u.test(before) || /[`*]\s*$/u.test(before)) {
        continue;
      }
      found.push({
        file: name,
        line: source.slice(0, match.index).split("\n").length,
        tag,
      });
    }
  }
  return found;
}

if (import.meta.main) {
  const found = clusters([
    ...classStrings(path.join(SRC, "components")),
    ...classStrings(path.join(SRC, "lib")),
    ...classStrings(path.join(SHOWCASE, "app")),
    ...classStrings(path.join(SHOWCASE, "demos")),
    ...classStrings(path.join(SHOWCASE, "registry")),
  ]);
  const open = found.filter((cluster) => acceptedReason(cluster) === undefined);

  const controls = rawControls(path.join(SHOWCASE, "demos"));
  const openControls = controls.filter(
    (control) =>
      ACCEPTED_RAW_CONTROLS[`${control.file}:${control.tag}`] === undefined
  );

  for (const cluster of found) {
    const reason = acceptedReason(cluster);
    console.log(
      `${reason === undefined ? "REPEATED" : "accepted"}  ${cluster.classes.length} classes  ${cluster.places.join("  ")}`
    );
    console.log(`    ${cluster.classes.join(" ")}`);
    if (reason !== undefined) {
      console.log(`    why: ${reason}`);
    }
  }
  for (const control of controls) {
    const reason = ACCEPTED_RAW_CONTROLS[`${control.file}:${control.tag}`];
    console.log(
      `${reason === undefined ? "RAW_CONTROL" : "accepted"}  <${control.tag}>  ${control.file}:${control.line}`
    );
    if (reason !== undefined) {
      console.log(`    why: ${reason}`);
    }
  }
  console.log(
    `Assemblies: ${found.length} repeated clusters of ${MIN_SHARED}+ classes (${open.length} not accepted), ${controls.length} raw demo controls (${openControls.length} not accepted)`
  );

  if (
    process.argv.includes("--strict") &&
    (open.length > 0 || openControls.length > 0)
  ) {
    console.error(
      "Move each repeated cluster into a shared utility or lib helper, replace raw demo controls with Parks primitives, or add a documented exception."
    );
    process.exit(1);
  }
}
