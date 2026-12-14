import type { PaletteName } from "@outfitter/parks/lib/palette";
import { contrastRatio } from "@outfitter/parks/rules/contrast";
import type { Rgb } from "@outfitter/parks/rules/contrast";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

import { paletteScope } from "./foreground";
import { hexOf, probe } from "./measure";

export const blends = [
  "normal",
  "screen",
  "multiply",
  "soft-light",
  "overlay",
  "luminosity",
] as const;
export type Blend = (typeof blends)[number];
export type Strategy = "Auto" | "Light" | "Dark";
export type Inks = { Light: string; Dark: string };

type Step = {
  fill: Rgb;
  hover: Rgb;
  amount: number;
  distance: number;
  chroma: number;
};
type Ramp = { source: string; side: keyof Inks; steps: Iterable<Step> };

// Measure the actual sRGB swatches, including gamut mapping and byte rounding.
function lab(scope: HTMLElement, hex: string) {
  scope.style.color = `oklab(from ${hex} l a b)`;
  const value = getComputedStyle(scope).color;
  if (!value.startsWith("oklab(")) {
    return [];
  }
  return value.slice(6, -1).split(/\s+/u).map(Number);
}

// Both paths use the same fractional lightness reduction. Only the mix
// scales chroma too. Measure after the browser converts to sRGB.
function* steps(
  scope: HTMLElement,
  original: string,
  start: number[],
  side: keyof Inks,
  source: string,
  lightnessOnly = false
): Generator<Step> {
  scope.style.setProperty("--brand-foreground", source);
  const end = side === "Light" ? "black" : "white";

  for (let amount = 0; amount <= 100; amount += 1) {
    const candidate = lightnessOnly
      ? `oklch(from ${original} calc(l * ${100 - amount} / 100) c h)`
      : `color-mix(in oklab, ${original}, ${end} ${amount}%)`;
    // A round trip through OKLCH can shift near-neutral sRGB bytes even at 0%.
    const fill = probe(scope, amount === 0 ? original : candidate);
    if (!fill) {
      return;
    }
    scope.style.setProperty("--brand", fill.hex);
    const hover = probe(scope, "var(--brand-hover)");
    if (!hover) {
      return;
    }
    const actual = lab(scope, fill.hex);
    const distance = Math.hypot(...actual.map((x, i) => x - (start[i] ?? 0)));
    yield {
      fill: fill.rgb,
      hover: hover.rgb,
      amount,
      distance,
      chroma: Math.hypot(...actual.slice(1)),
    };
  }
}

function withPalette<T>(
  graph: TokenGraph,
  palette: PaletteName,
  read: (scope: HTMLElement, original: string, start: number[]) => T[]
): T[] {
  const scope = paletteScope(graph, palette, "light");
  if (!scope) {
    return [];
  }
  try {
    const original = probe(scope, "var(--brand)");
    if (!original) {
      return [];
    }
    const start = lab(scope, original.hex);
    if (start.length !== 3 || !start.every(Number.isFinite)) {
      return [];
    }
    return read(scope, original.hex, start);
  } finally {
    scope.remove();
  }
}

// Build the two ramps once per palette and ink. Moving the opacity slider
// then only needs to composite the cached solid colours.
export function ramps(graph: TokenGraph, palette: PaletteName, inks: Inks) {
  return withPalette(graph, palette, (scope, original, start) =>
    (["Light", "Dark"] as const).map((side): Ramp => ({
      side,
      source: inks[side],
      steps: [...steps(scope, original, start, side, inks[side])],
    }))
  );
}

export const screenOpacity = 95;

export function screenFills(
  graph: TokenGraph,
  palette: PaletteName,
  source: string,
  target: number
) {
  return withPalette(graph, palette, (scope, original, start) =>
    // A single fixed mode needs only the steps up to the first pass.
    [false, true].flatMap((lightnessOnly) => {
      const ramp: Ramp = {
        side: "Light",
        source,
        steps: steps(scope, original, start, "Light", source, lightnessOnly),
      };
      const results = compare(
        [ramp],
        "Light",
        ["screen"],
        screenOpacity,
        target,
        true
      );
      return results.map((result) => ({
        ...result,
        lightnessOnly,
        originalChroma: Math.hypot(...start.slice(1)),
      }));
    })
  );
}

function pixel(
  ctx: CanvasRenderingContext2D,
  background: Rgb,
  source: string,
  blend: Blend,
  opacity: number
) {
  const fill = hexOf(background);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 1, 1);
  ctx.globalCompositeOperation = blend === "normal" ? "source-over" : blend;
  ctx.globalAlpha = opacity / 100;
  ctx.fillStyle = source;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  const ink: Rgb = [r, g, b];
  return { fill, ink: hexOf(ink), ratio: contrastRatio(background, ink) };
}

function measure(
  ctx: CanvasRenderingContext2D,
  ramp: Ramp,
  step: Step,
  blend: Blend,
  opacity: number
) {
  const rest = pixel(ctx, step.fill, ramp.source, blend, opacity);
  const hover = pixel(ctx, step.hover, ramp.source, blend, opacity);
  return {
    rest,
    hover,
    minimum: Math.min(rest.ratio, hover.ratio),
    source: ramp.source,
    side: ramp.side,
    amount: step.amount,
    distance: step.distance,
    chroma: step.chroma,
  };
}
type Sample = ReturnType<typeof measure>;

export function compare(
  ranges: Ramp[],
  strategy: Strategy,
  selected: readonly Blend[],
  opacity: number,
  target: number,
  adjust: boolean
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !ranges.length) {
    return [];
  }
  return selected.flatMap((blend) => {
    let best: Sample | undefined;
    let original: Sample | undefined;
    let peak = 0;
    for (const ramp of ranges) {
      if (strategy !== "Auto" && strategy !== ramp.side) {
        continue;
      }
      // Overlay and soft light need not be monotonic. Scan every step up to
      // the first pass on each side and prefer the smaller perceptual move.
      for (const step of ramp.steps) {
        const sample = measure(ctx, ramp, step, blend, opacity);
        if (!step.amount && (!original || sample.minimum > original.minimum)) {
          original = sample;
        }
        peak = Math.max(peak, sample.minimum);
        if (sample.minimum >= target) {
          if (
            !best ||
            sample.distance < best.distance ||
            (sample.distance === best.distance && sample.minimum > best.minimum)
          ) {
            best = sample;
          }
          break;
        }
        if (!adjust) {
          break;
        }
      }
    }
    if (!original) {
      return [];
    }
    const result = best ?? original;
    return [
      {
        ...result,
        blend,
        original: original.rest.fill,
        peak,
        passes: Boolean(best),
      },
    ];
  });
}
export type Comparison = ReturnType<typeof compare>[number];
