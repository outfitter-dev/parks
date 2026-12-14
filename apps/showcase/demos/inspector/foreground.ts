import { steps } from "@outfitter/parks/lib/palette";
import type { PaletteName } from "@outfitter/parks/lib/palette";
import { contrastRatio } from "@outfitter/parks/rules/contrast";
import { definitionFor } from "@outfitter/parks/rules/tokens";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

import { normalText } from "./contrast";
import { pairOn, probe } from "./measure";
import type { Measured } from "./measure";
import type { Mode } from "./model";

// Search toward the first passing shade on this palette, retaining the
// original fill when it already works. Test sRGB bytes before rounding ratios.
function adjust(
  scope: HTMLElement,
  original: Measured,
  label: Measured,
  light: boolean
) {
  const passes = (fill: Measured) =>
    contrastRatio(fill.rgb, label.rgb) >= normalText;
  if (passes(original)) {
    return original;
  }
  const shades = light
    ? steps.filter((step) => step >= 600)
    : steps.filter((step) => step <= 500).toReversed();
  for (const step of shades) {
    const end = probe(scope, `var(--color-brand-${step})`);
    if (!end || !passes(end)) {
      continue;
    }
    let best = end;
    let low = 0;
    let high = 100;
    while (high - low > 1) {
      const part = Math.floor((low + high) / 2);
      const fill = probe(
        scope,
        `color-mix(in oklch, ${end.css} ${part}%, ${original.css})`
      );
      if (fill && passes(fill)) {
        best = fill;
        high = part;
      } else {
        low = part;
      }
    }
    return best;
  }
  return original;
}

export function paletteScope(
  graph: TokenGraph,
  palette: PaletteName,
  mode: Mode
) {
  const brand = definitionFor(graph, "--brand", { mode });
  if (!brand) {
    return null;
  }
  // Recompute the shipped foreground and hover formulas in an isolated mode
  // scope. Neither the page theme nor the inspector's draft seeds are inputs.
  const scope = document.createElement("div");
  // Neutral shades are root-computed from the preset hue and tint.
  scope.dataset.inspectorScope = `base-${mode}`;
  scope.dataset.tone = "brand";
  scope.className = mode;
  scope.hidden = true;
  for (const step of steps) {
    scope.style.setProperty(
      `--color-brand-${step}`,
      `var(--color-${palette}-${step})`
    );
  }
  scope.style.setProperty("--brand", brand.value);
  scope.style.setProperty("--brand-hover-seed", "initial");
  document.body.append(scope);
  return scope;
}

export function foregroundSamples(
  graph: TokenGraph,
  palette: PaletteName,
  mode: Mode,
  white: boolean
) {
  const scope = paletteScope(graph, palette, mode);
  if (!scope) {
    return [];
  }
  try {
    const original = probe(scope, "var(--brand)");
    const autoFill = probe(scope, "var(--button-solid)");
    const auto = probe(scope, "var(--button-solid-ink)");
    const autoHover = probe(scope, "var(--button-solid-hover)");
    const light = probe(scope, white ? "#ffffff" : "#fafafa");
    const dark = probe(scope, "#171717");
    if (!original || !autoFill || !auto || !autoHover || !light || !dark) {
      return [];
    }
    return [
      {
        name: "Auto",
        label: auto,
        fill: autoFill,
        hover: autoHover,
        blend: true,
      },
      {
        name: "Light",
        label: light,
        fill: adjust(scope, original, light, true),
        blend: false,
      },
      {
        name: "Dark",
        label: dark,
        fill: adjust(scope, original, dark, false),
        blend: false,
      },
    ].flatMap((sample) => {
      if (sample.hover) {
        const restPair = pairOn(
          sample.fill,
          sample.fill,
          sample.label,
          1,
          "screen"
        );
        const hoverPair = pairOn(
          sample.hover,
          sample.hover,
          sample.label,
          1,
          "screen"
        );
        return [
          {
            ...sample,
            restRatio: restPair.ratio,
            hoverRatio: hoverPair.ratio,
          },
        ];
      }
      scope.style.setProperty("--brand", sample.fill.css);
      scope.style.setProperty("--brand-foreground", sample.label.css);
      const hover = probe(scope, "var(--brand-hover)");
      if (!hover) {
        return [];
      }
      return [
        {
          ...sample,
          hover,
          restRatio: contrastRatio(sample.label.rgb, sample.fill.rgb),
          hoverRatio: contrastRatio(sample.label.rgb, hover.rgb),
        },
      ];
    });
  } finally {
    scope.remove();
  }
}
