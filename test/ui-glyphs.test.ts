import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import type { GlyphKind, GlyphMeasure } from "../packages/parks/src/lib/glyph";
import { glyphKind, opticalShift } from "../packages/parks/src/lib/glyph";

const styles = join(import.meta.dirname, "../packages/parks/src/styles");
const globals = readFileSync(join(styles, "globals.css"), "utf8");
const glyphs = readFileSync(join(styles, "glyphs.css"), "utf8");
const kinds: GlyphKind[] = ["media", "caret", "chevron", "arrow", "other"];

function measure(x: number, y: number, fill = 1): GlyphMeasure {
  return {
    style: "bold",
    name: "fixture",
    fill,
    mass: { x, y },
    hull: { x, y },
  };
}

/** The shift a generated rule gives a glyph, as fractions of its box. */
function shiftOf(className: string) {
  const rule = new RegExp(
    `\\.${className} \\{\\s*--gx: ([^;]+);\\s*--gy: ([^;]+);`,
    "u"
  ).exec(glyphs);
  const value = (raw: string | undefined) =>
    raw === undefined ? 0 : Number.parseFloat(raw) / 100;
  return rule ? { x: value(rule[1]), y: value(rule[2]) } : null;
}

describe("glyph kinds", () => {
  test("sorts glyphs into the families the theme tunes", () => {
    expect(glyphKind("play", "bold")).toBe("media");
    expect(glyphKind("alt-arrow-right", "linear")).toBe("chevron");
    expect(glyphKind("double-alt-arrow-down", "bold")).toBe("caret");
    expect(glyphKind("arrow-left", "linear")).toBe("arrow");
    expect(glyphKind("share", "bold")).toBe("arrow");
    expect(glyphKind("bell", "linear")).toBe("other");
  });
});

describe("optical shift", () => {
  test("moves a glyph halfway back toward the box centre", () => {
    // Weight 1 unit left of centre on the 24-unit grid: half of 1/24.
    expect(opticalShift(measure(11, 12)).x).toBeCloseTo(1 / 48);
    expect(opticalShift(measure(11, 12)).y).toBe(0);
  });

  test("drops shifts under the floor", () => {
    expect(opticalShift(measure(11.8, 12))).toEqual({ x: 0, y: 0 });
  });

  test("leaves diagonal glyphs where their box puts them", () => {
    expect(opticalShift(measure(10, 14))).toEqual({ x: 0, y: 0 });
  });

  test("caps a large shift at a quarter of the box", () => {
    expect(opticalShift(measure(-20, 12)).x).toBe(0.25);
  });

  test("blends toward the hull centre for line glyphs", () => {
    const line = { ...measure(10, 12, 0.1), hull: { x: 12, y: 12 } };
    expect(opticalShift(line)).toEqual({ x: 0, y: 0 });
  });
});

describe("glyphs.css", () => {
  test("is imported by the theme, with a strength for every family", () => {
    expect(globals).toContain('@import "./glyphs.css";');
    for (const kind of kinds) {
      expect(globals).toMatch(new RegExp(`--optical-${kind}: [\\d.]+;`, "u"));
    }
    expect(globals).toMatch(/--optical-chevron: 3;/u);
  });

  test("points chevrons, carets and media toward their point", () => {
    for (const name of [
      "alt-arrow-right-linear",
      "alt-arrow-right-bold",
      "double-alt-arrow-right-linear",
      "play-bold",
      "skip-next-bold",
    ]) {
      const shift = shiftOf(`solar-${name}`);
      expect(shift?.x, name).toBeGreaterThan(0);
      expect(shift?.y, name).toBe(0);
    }
    expect(shiftOf("solar-alt-arrow-down-bold")?.y).toBeGreaterThan(0);
    expect(shiftOf("solar-alt-arrow-left-linear")?.x).toBeLessThan(0);
  });

  test("moves arrows toward their tail and leaves diagonals alone", () => {
    expect(shiftOf("solar-arrow-left-bold")?.x).toBeGreaterThan(0);
    expect(shiftOf("solar-arrow-right-bold")?.x).toBeLessThan(0);
    expect(shiftOf("solar-arrow-right-up-bold")).toBeNull();
  });

  test("scales each glyph by its family and by context", () => {
    expect(glyphs).toMatch(
      /calc\(var\(--gx\) \* var\(--optical-chevron, 1\) \* var\(--optical, 1\)\)/u
    );
  });
});
