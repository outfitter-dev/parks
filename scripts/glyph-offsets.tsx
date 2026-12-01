/**
 * Measures where each Solar glyph's weight sits and writes the optical
 * offsets Parks applies to it (docs/ui.md, "Optical glyph centering").
 *
 * A glyph is placed by its box. Some glyphs look off centre in that box:
 * a play triangle, a chevron, an arrow head. This script rasterizes every
 * linear and bold glyph in Chromium, finds its visual centre, and writes a
 * nudge toward the box centre into src/styles/glyphs.css. Needs Chromium for
 * playwright-core (`bunx playwright-core install chromium-headless-shell`).
 *
 *   bun scripts/glyph-offsets.tsx           writes glyphs.css
 *   bun scripts/glyph-offsets.tsx --check   fails when glyphs.css is stale
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { chromium } from "playwright-core";
import type { ComponentType } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { GlyphKind, GlyphMeasure } from "../packages/parks/src/lib/glyph";
import { glyphKind, opticalShift } from "../packages/parks/src/lib/glyph";

const repo = path.join(import.meta.dirname, "..");
const output = path.join(repo, "packages/parks/src/styles/glyphs.css");
const styles = ["linear", "bold"] as const;
/** Matches --icon-stroke in globals.css; linear glyphs are measured at it. */
const stroke = 2;
/** Raster size for measuring, in pixels. */
const raster = 240;

const require = createRequire(path.join(repo, "packages/parks/package.json"));
const solarRoot = path.dirname(
  require.resolve("@solar-icons/react/package.json")
);
const solarVersion: unknown = JSON.parse(
  readFileSync(path.join(solarRoot, "package.json"), "utf8")
).version;

type Glyph = { style: string; name: string; markup: string };

function isComponent(value: unknown): value is ComponentType<object> {
  return (
    typeof value === "function" ||
    (typeof value === "object" && value !== null && "$$typeof" in value)
  );
}

async function loadGlyph(style: string, file: string): Promise<Glyph> {
  const dir = path.join(solarRoot, "dist/icons", style);
  const module: Record<string, unknown> = await import(
    pathToFileURL(path.join(dir, file)).href
  );
  const icon = Object.values(module).find(isComponent);
  if (!icon) {
    throw new Error(`No component in ${style}/${file}`);
  }
  const markup = renderToStaticMarkup(
    createElement(icon, {
      color: "#000",
      size: raster,
      ...(style === "linear" ? { strokeWidth: stroke } : {}),
    })
  );
  return { style, name: file.slice(0, -".mjs".length), markup };
}

function loadGlyphs(): Promise<Glyph[]> {
  return Promise.all(
    styles.flatMap((style) =>
      readdirSync(path.join(solarRoot, "dist/icons", style))
        .filter((file) => file.endsWith(".mjs"))
        .toSorted()
        .map((file) => loadGlyph(style, file))
    )
  );
}

const glyphs = await loadGlyphs();

// PARKS_CHROMIUM points at a Chromium already on the machine.
const browser = await chromium.launch(
  process.env.PARKS_CHROMIUM
    ? { executablePath: process.env.PARKS_CHROMIUM }
    : {}
);
const page = await browser.newPage();
const measures: GlyphMeasure[] = await page.evaluate(
  async ({ list, size }) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("No 2D canvas");
    }
    /** Convex hull area and centroid of a point set (monotone chain). */
    function hull(points: [number, number][]) {
      points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cross = (
        o: [number, number],
        a: [number, number],
        b: [number, number]
      ) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lower: [number, number][] = [];
      const upper: [number, number][] = [];
      for (const p of points) {
        while (
          lower.length > 1 &&
          cross(lower.at(-2) ?? p, lower.at(-1) ?? p, p) <= 0
        ) {
          lower.pop();
        }
        lower.push(p);
      }
      for (const p of points.toReversed()) {
        while (
          upper.length > 1 &&
          cross(upper.at(-2) ?? p, upper.at(-1) ?? p, p) <= 0
        ) {
          upper.pop();
        }
        upper.push(p);
      }
      const ring = [...lower.slice(0, -1), ...upper.slice(0, -1)];
      let area = 0;
      let cx = 0;
      let cy = 0;
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length] ?? a;
        const c = a[0] * b[1] - b[0] * a[1];
        area += c;
        cx += (a[0] + b[0]) * c;
        cy += (a[1] + b[1]) * c;
      });
      return area === 0
        ? { area: 0, x: size / 2, y: size / 2 }
        : { area: Math.abs(area) / 2, x: cx / (3 * area), y: cy / (3 * area) };
    }
    const images = await Promise.all(
      list.map(async (glyph) => {
        const image = new Image();
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(glyph.markup)}`;
        await image.decode();
        return { glyph, image };
      })
    );
    const results = [];
    for (const { glyph, image } of images) {
      context.clearRect(0, 0, size, size);
      context.drawImage(image, 0, 0, size, size);
      const data = context.getImageData(0, 0, size, size).data;
      let sx = 0;
      let sy = 0;
      let sw = 0;
      const points: [number, number][] = [];
      for (let y = 0; y < size; y += 1) {
        let first = -1;
        let last = -1;
        for (let x = 0; x < size; x += 1) {
          const alpha = data[(y * size + x) * 4 + 3] ?? 0;
          if (alpha === 0) {
            continue;
          }
          sx += (x + 0.5) * alpha;
          sy += (y + 0.5) * alpha;
          sw += alpha;
          if (first < 0) {
            first = x;
          }
          last = x;
        }
        if (first >= 0) {
          points.push(
            [first, y],
            [first, y + 1],
            [last + 1, y],
            [last + 1, y + 1]
          );
        }
      }
      const unit = 24 / size;
      const shape = hull(points);
      results.push({
        style: glyph.style,
        name: glyph.name,
        fill: sw === 0 ? 0 : sw / 255 / Math.max(1, shape.area),
        mass:
          sw === 0
            ? { x: 12, y: 12 }
            : { x: (sx / sw) * unit, y: (sy / sw) * unit },
        hull: { x: shape.x * unit, y: shape.y * unit },
      });
    }
    return results;
  },
  {
    list: glyphs.map(({ style, name, markup }) => ({ style, name, markup })),
    size: raster,
  }
);
await browser.close();

/** Percent of the box, rounded so the file stays stable across machines. */
const percent = (value: number) => {
  const rounded = Math.round(value * 1000) / 10;
  // 0% not 0: a unitless calc() result is not a valid translate length.
  return `${rounded === 0 ? 0 : rounded}%`;
};

const byKind = new Map<GlyphKind, string[]>();
const rules: string[] = [];
for (const measure of measures) {
  const shift = opticalShift(measure);
  if (shift.x === 0 && shift.y === 0) {
    continue;
  }
  const selector = `.solar-${measure.name}-${measure.style}`;
  const kind = glyphKind(measure.name, measure.style);
  byKind.set(kind, [...(byKind.get(kind) ?? []), selector]);
  rules.push(
    `  ${selector} { --gx: ${percent(shift.x)}; --gy: ${percent(shift.y)}; }`
  );
}

const kindRules = [...byKind.entries()]
  .toSorted(([a], [b]) => a.localeCompare(b))
  .map(
    ([kind, selectors]) =>
      `  :where(${selectors.join(", ")}) {\n    transform: translate(\n      calc(var(--gx) * var(--optical-${kind}, 1) * var(--optical, 1)),\n      calc(var(--gy) * var(--optical-${kind}, 1) * var(--optical, 1))\n    );\n  }`
  );

const raw = `/*
 * Generated by scripts/glyph-offsets.tsx from @solar-icons/react ${String(solarVersion)}.
 * Do not edit by hand; run \`bun scripts/glyph-offsets.tsx\`.
 *
 * Optical centering for Solar glyphs (docs/ui.md, "Optical glyph
 * centering"). Each glyph listed here looks off centre in its box, so it
 * moves a little toward the box centre: --gx and --gy are that shift as a
 * share of the glyph's own size. The theme's --optical-<kind> scales it per
 * family, and --optical on any ancestor scales it for a context (0 turns it
 * off).
 */
@layer base {
${kindRules.join("\n")}
${rules.join("\n")}
}
`;

// Format with the repo's formatter so the committed file passes format:check.
const formatted = spawnSync("bunx", ["oxfmt", `--stdin-filepath=${output}`], {
  cwd: repo,
  input: raw,
  encoding: "utf8",
});
if (formatted.status !== 0) {
  throw new Error(`oxfmt failed: ${formatted.stderr}`);
}
const css = formatted.stdout;

if (process.argv.includes("--check")) {
  const current = readFileSync(output, "utf8");
  if (current !== css) {
    console.error(
      "packages/parks/src/styles/glyphs.css is stale. Run `bun scripts/glyph-offsets.tsx`."
    );
    process.exit(1);
  }
  console.log(`glyphs.css is current (${rules.length} glyphs).`);
} else {
  writeFileSync(output, css);
  console.log(
    `Wrote ${rules.length} glyph offsets to ${path.relative(repo, output)}.`
  );
}
