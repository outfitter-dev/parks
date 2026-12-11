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
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { chromium } from "playwright-core";
import type { Browser } from "playwright-core";
import type { ComponentType } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Button } from "../packages/parks/src/components/button";
import type { GlyphKind, GlyphMeasure } from "../packages/parks/src/lib/glyph";
import { glyphKind, opticalShift } from "../packages/parks/src/lib/glyph";

const repo = path.join(import.meta.dirname, "..");
const output = path.join(repo, "packages/parks/src/styles/glyphs.css");
const globals = path.join(repo, "packages/parks/src/styles/globals.css");
const styles = ["linear", "bold"] as const;

/** A numeric custom property from the theme, read from globals.css. */
function themeNumber(name: string): number {
  const match = new RegExp(`${name}:\\s*([\\d.]+);`, "u").exec(
    readFileSync(globals, "utf8")
  );
  if (!match?.[1]) {
    throw new Error(`${name} is missing from globals.css`);
  }
  return Number(match[1]);
}

/** The theme's --icon-stroke; linear glyphs are measured at it. */
const stroke = themeNumber("--icon-stroke");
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

async function loadIcon(
  style: string,
  file: string
): Promise<ComponentType<object>> {
  const dir = path.join(solarRoot, "dist/icons", style);
  const module: Record<string, unknown> = await import(
    pathToFileURL(path.join(dir, file)).href
  );
  const icon = Object.values(module).find(isComponent);
  if (!icon) {
    throw new Error(`No component in ${style}/${file}`);
  }
  return icon;
}

async function loadGlyph(style: string, file: string): Promise<Glyph> {
  const icon = await loadIcon(style, file);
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

/** Percent of the box, rounded so the file stays stable across machines. */
function percent(value: number): string {
  const rounded = Math.round(value * 1000) / 10;
  // 0% not 0: a unitless calc() result is not a valid translate length.
  return `${rounded === 0 ? 0 : rounded}%`;
}

/**
 * Renders real Solar glyphs inside Parks buttons through the compiled theme
 * and checks the shift each one ends up with, so the stylesheet is proven
 * in a browser and not only compared as text.
 */
async function checkRendered(
  renderer: Browser,
  measuredGlyphs: GlyphMeasure[]
): Promise<string[]> {
  const size = 16;
  const shifts = new Map(
    measuredGlyphs.map((m) => [`${m.name}-${m.style}`, opticalShift(m)])
  );
  // The stylesheet stores shifts rounded to 0.1%, so expect the rounded value.
  const expectX = (key: string, kind: GlyphKind) =>
    (Number.parseFloat(percent(shifts.get(key)?.x ?? 0)) / 100) *
    themeNumber(`--optical-${kind}`) *
    size;
  const cases = [
    {
      id: "play",
      style: "bold",
      name: "play",
      expect: expectX("play-bold", "media"),
    },
    {
      id: "chevron",
      style: "linear",
      name: "alt-arrow-right",
      expect: expectX("alt-arrow-right-linear", "chevron"),
    },
    { id: "diagonal", style: "linear", name: "arrow-right-up", expect: 0 },
    { id: "off", style: "bold", name: "play", expect: 0, off: true },
  ];
  const specimens = await Promise.all(
    cases.map(async (c) => {
      const Icon = await loadIcon(c.style, `${c.name}.mjs`);
      const button = renderToStaticMarkup(
        createElement(
          Button,
          { size: "icon", variant: "outline" },
          createElement(Icon, { size })
        )
      );
      return `<div data-case="${c.id}"${c.off ? ' style="--optical: 0"' : ""}>${button}</div>`;
    })
  );
  const work = mkdtempSync(path.join(tmpdir(), "parks-glyphs-"));
  const fixture = path.join(work, "fixture.html");
  writeFileSync(fixture, specimens.join("\n"));
  const input = path.join(work, "input.css");
  const compiledCss = path.join(work, "output.css");
  writeFileSync(input, `@import "${globals}";\n@source "${fixture}";\n`);
  const compiled = spawnSync(
    "bunx",
    ["@tailwindcss/cli", "-i", input, "-o", compiledCss],
    { cwd: repo, stdio: "inherit" }
  );
  if (compiled.status !== 0) {
    return ["Tailwind could not compile the glyph fixture"];
  }
  const view = await renderer.newPage();
  let found: { id: string; x: number }[];
  try {
    await view.setContent(
      `<!doctype html><html><head><style>${readFileSync(compiledCss, "utf8")}</style></head><body>${specimens.join("")}</body></html>`
    );
    found = await view.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-case]")].map(
        (element) => {
          const svg = element.querySelector("svg");
          const matrix = svg
            ? new DOMMatrix(getComputedStyle(svg).transform)
            : null;
          return {
            id: element.dataset.case ?? "",
            x: matrix ? matrix.e : Number.NaN,
          };
        }
      )
    );
  } finally {
    await view.close();
  }
  const failures: string[] = [];
  for (const c of cases) {
    const x = found.find((f) => f.id === c.id)?.x ?? Number.NaN;
    if (!(Math.abs(x - c.expect) < 0.01)) {
      failures.push(
        `${c.id}: ${c.style}/${c.name} shifts ${x.toFixed(3)}px, expected ${c.expect.toFixed(3)}px`
      );
    }
  }
  for (const c of cases.slice(0, 2)) {
    if (c.expect === 0) {
      failures.push(`${c.id}: expected a shift, so this case proves nothing`);
    }
  }
  return failures;
}

const glyphs = await loadGlyphs();

// PARKS_CHROMIUM points at a Chromium already on the machine.
const browser = await chromium.launch(
  process.env.PARKS_CHROMIUM
    ? { executablePath: process.env.PARKS_CHROMIUM }
    : {}
);

let measures: GlyphMeasure[];
try {
  const page = await browser.newPage();
  measures = await page.evaluate(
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
          : {
              area: Math.abs(area) / 2,
              x: cx / (3 * area),
              y: cy / (3 * area),
            };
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
  await page.close();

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
    if (current === css) {
      const failures = await checkRendered(browser, measures);
      if (failures.length > 0) {
        console.error(
          `Rendered glyph shifts are wrong:\n${failures.join("\n")}`
        );
        process.exitCode = 1;
      } else {
        console.log(
          `glyphs.css is current (${rules.length} glyphs) and renders as measured.`
        );
      }
    } else {
      console.error(
        "packages/parks/src/styles/glyphs.css is stale. Run `bun scripts/glyph-offsets.tsx`."
      );
      process.exitCode = 1;
    }
  } else {
    writeFileSync(output, css);
    console.log(
      `Wrote ${rules.length} glyph offsets to ${path.relative(repo, output)}.`
    );
  }
} finally {
  await browser.close();
}
