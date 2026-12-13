import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { paletteNames } from "../packages/parks/src/lib/palette";
import {
  compileTheme,
  defaultTheme,
  presets,
} from "../packages/parks/src/lib/theme";
import { renderDefaultTheme, themePath } from "../scripts/ui-theme";

describe("default theme", () => {
  it("themes/outfitter.css is what scripts/ui-theme.ts writes", () => {
    expect(readFileSync(themePath, "utf8")).toBe(renderDefaultTheme());
  });

  it("is the outfitter preset", () => {
    expect(defaultTheme).toBe(presets.outfitter.values);
  });

  it("sets only seed variables", () => {
    const names = Array.from(
      compileTheme(defaultTheme).matchAll(/(?<name>--[a-z0-9-]+):/gu),
      (match) => match.groups?.name ?? ""
    );
    const derived = new Set([
      "--primary",
      "--background",
      "--foreground",
      "--card",
      "--muted",
      "--border",
    ]);
    expect(names.filter((name) => derived.has(name))).toEqual([]);
  });

  it("picks a control ladder step for --control-h in every preset", () => {
    expect(presets.outfitter.values.shape.control).toBe("default");
    expect(presets.linear.values.shape.control).toBe("sm");
    expect(compileTheme(presets.outfitter.values)).toContain(
      "--control-h: var(--control-h-default);"
    );
    expect(compileTheme(presets.linear.values)).toContain(
      "--control-h: var(--control-h-sm);"
    );
    expect(
      compileTheme({
        ...defaultTheme,
        shape: { ...defaultTheme.shape, control: "lg" },
      })
    ).toContain("--control-h: var(--control-h-lg);");
  });

  it("keeps ink hover separate and maps brand primary to brand hover", () => {
    expect(compileTheme(presets.outfitter.values)).not.toContain(
      "--primary-hover-seed"
    );
    expect(compileTheme(presets.linear.values)).toContain(
      "--primary-hover-seed: var(--brand-hover);"
    );
  });

  it("darkens grey brand hover while chromatic brand hover stays light", () => {
    const greyPalettes = new Set(["slate", "gray", "zinc", "stone", "neutral"]);

    for (const brand of paletteNames) {
      const css = compileTheme({
        ...defaultTheme,
        color: { ...defaultTheme.color, brand, primary: "brand" },
      });

      expect(css.includes("--brand-hover-seed"), brand).toBe(
        greyPalettes.has(brand)
      );
      expect(css, brand).toContain("--primary-hover-seed: var(--brand-hover);");
    }
  });
});
