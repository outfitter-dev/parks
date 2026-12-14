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

type Step = { fill: Rgb; hover: Rgb; amount: number; distance: number };
type Ramp = { source: string; side: keyof Inks; steps: Step[] };

// Measure the actual sRGB swatches, including gamut mapping and byte rounding.
function lab(scope: HTMLElement, hex: string) {
  scope.style.color = `oklab(from ${hex} l a b)`;
  const value = getComputedStyle(scope).color;
  if (!value.startsWith("oklab(")) {
    return [];
  }
  return value.slice(6, -1).split(/\s+/u).map(Number);
}

// Build the two ramps once per palette and ink. Moving the opacity slider
// then only needs to composite the cached solid colours.
export function ramps(graph: TokenGraph, palette: PaletteName, inks: Inks) {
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
    return (["Light", "Dark"] as const).map((side): Ramp => {
      const source = inks[side];
      scope.style.setProperty("--brand-foreground", source);
      const end = side === "Light" ? "black" : "white";
      const steps: Step[] = [];
      for (let amount = 0; amount <= 100; amount += 1) {
        const fill = probe(
          scope,
          `color-mix(in oklab, ${original.hex}, ${end} ${amount}%)`
        );
        if (!fill) {
          return { source, side, steps: [] };
        }
        scope.style.setProperty("--brand", fill.hex);
        const hover = probe(scope, "var(--brand-hover)");
        if (!hover) {
          return { source, side, steps: [] };
        }
        const distance = Math.hypot(
          ...lab(scope, fill.hex).map((x, i) => x - (start[i] ?? 0))
        );
        steps.push({ fill: fill.rgb, hover: hover.rgb, amount, distance });
      }
      return { source, side, steps };
    });
  } finally {
    scope.remove();
  }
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
  if (
    !ctx ||
    ranges.length !== 2 ||
    ranges.some((range) => !range.steps.length)
  ) {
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
