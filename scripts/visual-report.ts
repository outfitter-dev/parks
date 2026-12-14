/**
 * A before/after report of the showcase for review, not a gate.
 *
 *   bun scripts/visual-report.ts --base <checkout> [--head <checkout>]
 *     [--routes /components/button,/components/inputs] [--out <dir>]
 *
 * Each checkout needs a built showcase (`bun run build`). The script serves
 * both exports, captures every titled section in light and dark, resting,
 * hovered and keyboard-focused, and compares the pictures pixel by pixel.
 * Changed sections are grouped by page, section, theme and state, and each
 * names what probably moved it: properties whose computed value changed are
 * marked measured; causes read from the token graph and component map are
 * marked inferred. It writes report.md, report.json and index.html, and
 * always exits 0 unless it could not run.
 */
/* eslint-disable no-await-in-loop -- comparisons run one at a time in a single page */
import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { captureShowcase } from "./visual-capture";
import type { Capture } from "./visual-capture";
import { compareSources, explain } from "./visual-trace";
import type { Cause } from "./visual-trace";

const { values: options } = parseArgs({
  options: {
    base: { type: "string" },
    head: { type: "string", default: path.join(import.meta.dirname, "..") },
    routes: { type: "string" },
    out: { type: "string", default: "visual-report" },
  },
});
if (!options.base) {
  console.error("usage: visual-report --base <checkout> [--head <checkout>]");
  process.exit(2);
}
const baseRoot = path.resolve(options.base);
const headRoot = path.resolve(options.head);
const out = path.resolve(options.out);
const exportOf = (root: string) => path.join(root, "apps/showcase/out");

/** Component and primitive pages a built showcase exports. */
function exportedRoutes(root: string): string[] {
  return ["components", "primitives"].flatMap((group) =>
    readdirSync(path.join(exportOf(root), group))
      .filter((file) => file.endsWith(".html"))
      .map((file) => `/${group}/${file.replace(/\.html$/u, "")}`)
  );
}

type Comparison = {
  pixels: number;
  total: number;
  sized: boolean;
  diff?: string;
};

/** Compares two PNGs in the page; changed pixels are painted magenta. */
async function compare(
  page: Page,
  before: string,
  after: string
): Promise<Comparison> {
  const read = (file: string) =>
    `data:image/png;base64,${readFileSync(file).toString("base64")}`;
  return await page.evaluate(
    async ([a, b]) => {
      const load = async (source: string) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        return image;
      };
      const [left, right] = await Promise.all([load(a), load(b)]);
      const width = Math.max(left.width, right.width);
      const height = Math.max(left.height, right.height);
      const pixelsOf = (image: HTMLImageElement) => {
        const canvas = new OffscreenCanvas(width, height);
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("no 2d context");
        }
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, width, height);
      };
      const one = pixelsOf(left);
      const two = pixelsOf(right);
      const sized = left.width !== right.width || left.height !== right.height;
      let pixels = 0;
      for (let at = 0; at < one.data.length; at += 4) {
        const delta = Math.max(
          Math.abs((one.data[at] ?? 0) - (two.data[at] ?? 0)),
          Math.abs((one.data[at + 1] ?? 0) - (two.data[at + 1] ?? 0)),
          Math.abs((one.data[at + 2] ?? 0) - (two.data[at + 2] ?? 0)),
          Math.abs((one.data[at + 3] ?? 0) - (two.data[at + 3] ?? 0))
        );
        if (delta > 8) {
          pixels += 1;
          two.data.set([255, 0, 255, 255], at);
        } else {
          // Unchanged pixels fade, so the change stands out.
          two.data[at + 3] = 64;
        }
      }
      if (pixels === 0 && !sized) {
        return { pixels, total: width * height, sized };
      }
      const canvas = new OffscreenCanvas(width, height);
      canvas.getContext("2d")?.putImageData(two, 0, 0);
      const blob = await canvas.convertToBlob({ type: "image/png" });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (const byte of bytes) {
        binary += String.fromCodePoint(byte);
      }
      return { pixels, total: width * height, sized, diff: btoa(binary) };
    },
    [read(before), read(after)]
  );
}

type Row = {
  route: string;
  section: string;
  theme: string;
  state: string;
  pixels: number;
  share: number;
  sized: boolean;
  before: string;
  after: string;
  diff?: string;
  components: string[];
  causes: Cause[];
};

const started = performance.now();
const { head: parks, changes } = compareSources(baseRoot, headRoot);
const baseRoutes = new Set(exportedRoutes(baseRoot));
const headRoutes = new Set(exportedRoutes(headRoot));
// A page added or removed between the checkouts is captured on its own
// side only, and its sections are listed as new or removed.
const routes = options.routes?.split(",") ?? [
  ...new Set([...headRoutes, ...baseRoutes]),
];
const absent = routes.filter(
  (route) => !baseRoutes.has(route) && !headRoutes.has(route)
);
if (absent.length > 0) {
  console.error(`Neither showcase exports: ${absent.join(", ")}`);
  process.exit(2);
}
// Only replace a folder this script wrote; never empty someone else's.
if (
  existsSync(out) &&
  readdirSync(out).length > 0 &&
  !existsSync(path.join(out, "report.json"))
) {
  console.error(
    `${out} already holds other files; choose an empty or new --out folder.`
  );
  process.exit(2);
}
rmSync(out, { recursive: true, force: true });

const browser = await chromium.launch();
const baseServer = await resolveShowcaseUrl(undefined, exportOf(baseRoot));
const headServer = await resolveShowcaseUrl(undefined, exportOf(headRoot));
const rows: Row[] = [];
const missing: string[] = [];
/** Fewer changed pixels than this, at the same size, count as noise. */
const noiseFloor = 12;
const belowFloor: string[] = [];
let captured = 0;
let skipped: string[] = [];
try {
  const [before, after] = await Promise.all([
    captureShowcase(
      browser,
      baseServer.url,
      routes.filter((route) => baseRoutes.has(route)),
      path.join(out, "base")
    ),
    captureShowcase(
      browser,
      headServer.url,
      routes.filter((route) => headRoutes.has(route)),
      path.join(out, "head")
    ),
  ]);
  captured = after.captures.length;
  skipped = [...new Set([...before.skipped, ...after.skipped])];
  const byKey = new Map<string, Capture>(
    before.captures.map((capture) => [capture.key, capture])
  );
  const page = await browser.newPage();
  for (const capture of after.captures) {
    const old = byKey.get(capture.key);
    byKey.delete(capture.key);
    if (!old) {
      missing.push(`new: ${capture.key}`);
      continue;
    }
    const result = await compare(page, old.file, capture.file);
    if (result.pixels === 0 && !result.sized) {
      continue;
    }
    // Glyph edges can land a fraction of a pixel apart between two loads of
    // the same build; a handful of pixels is noise, not a change.
    if (result.pixels < noiseFloor && !result.sized) {
      belowFloor.push(capture.key);
      continue;
    }
    let diff: string | undefined;
    if (result.diff) {
      const file = capture.file.replace(/\.png$/u, ".diff.png");
      writeFileSync(file, Buffer.from(result.diff, "base64"));
      diff = path.relative(out, file);
    }
    rows.push({
      route: capture.route,
      section: capture.section,
      theme: capture.theme,
      state: capture.state,
      pixels: result.pixels,
      share: result.pixels / Math.max(1, result.total),
      sized: result.sized,
      before: path.relative(out, old.file),
      after: path.relative(out, capture.file),
      diff,
      ...explain(parks, changes, capture.slots, old.values, capture.values),
    });
  }
  missing.push(...[...byKey.keys()].map((key) => `removed: ${key}`));
} finally {
  await browser.close();
  await baseServer.close();
  await headServer.close();
}
const seconds = Math.round((performance.now() - started) / 1000);

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  }
  return groups;
}

function causeList(causes: readonly Cause[]): string {
  if (causes.length === 0) {
    return "no source change explains it (showcase change or noise)";
  }
  return causes.map((cause) => `${cause.kind}: ${cause.text}`).join("; ");
}

const families = groupBy(rows, (row) => row.route);
const lines = [
  "# Visual change report",
  "",
  `${captured} captures across ${routes.length} pages in ${seconds}s (${skipped.length} states skipped because the control hid its section). ${rows.length} changed in ${families.size} page${families.size === 1 ? "" : "s"}; ${belowFloor.length} under the ${noiseFloor}-pixel noise floor. Review only; this report never fails a build.`,
  "",
  `Source changes: ${changes.tokens.length} properties, ${changes.utilities.length} utilities, ${changes.components.length} component files.`,
  ...[
    ["Properties", changes.tokens],
    ["Utilities", changes.utilities],
    ["Components", changes.components],
  ].flatMap(([label, names]) =>
    Array.isArray(names) && names.length > 0
      ? [`- ${String(label)}: ${names.join(", ")}`]
      : []
  ),
  "",
];
for (const [route, group] of families) {
  lines.push(`## ${route}`, "");
  for (const [section, sectionRows] of groupBy(group, (row) => row.section)) {
    const first = sectionRows[0];
    lines.push(
      `### ${section}`,
      "",
      `Components: ${first?.components.join(", ") || "none detected"}. Why: ${causeList(first?.causes ?? [])}.`,
      "",
      "| Theme | State | Changed pixels | Size changed |",
      "| --- | --- | --- | --- |",
      ...sectionRows.map(
        (row) =>
          `| ${row.theme} | ${row.state} | ${row.pixels} (${(row.share * 100).toFixed(2)}%) | ${row.sized ? "yes" : "no"} |`
      ),
      ""
    );
  }
}
if (missing.length > 0) {
  lines.push(
    "## Sections added or removed",
    "",
    ...missing.map((key) => `- ${key}`),
    ""
  );
}
writeFileSync(path.join(out, "report.md"), lines.join("\n"));
writeFileSync(
  path.join(out, "report.json"),
  JSON.stringify(
    { seconds, captured, skipped, belowFloor, routes, changes, rows, missing },
    null,
    2
  )
);

const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const figures = rows
  .map(
    (row) => `<section>
<h2>${escape(`${row.route} · ${row.section} · ${row.theme} · ${row.state}`)}</h2>
<p>${row.pixels} pixels changed${row.sized ? ", size changed" : ""}. ${escape(causeList(row.causes))}</p>
<div class="pair"><figure><img src="${row.before}" alt=""><figcaption>Before</figcaption></figure><figure><img src="${row.after}" alt=""><figcaption>After</figcaption></figure>${row.diff ? `<figure><img src="${row.diff}" alt=""><figcaption>Changed pixels</figcaption></figure>` : ""}</div>
</section>`
  )
  .join("\n");
writeFileSync(
  path.join(out, "index.html"),
  `<!doctype html><meta charset="utf-8"><title>Visual change report</title>
<style>body{font:14px system-ui;margin:2rem;color:#222}.pair{display:flex;gap:1rem;flex-wrap:wrap}figure{margin:0}img{max-width:100%;border:1px solid #ccc}h2{font-size:15px;margin-top:2rem}</style>
<h1>Visual change report</h1><p>${escape(lines[2] ?? "")}</p>${figures}`
);
console.log(lines.slice(0, 7).join("\n"));
console.log(`Report: ${path.join(out, "report.md")}`);
