/**
 * Label/fill contrast per state and mode, from measured colours, and the
 * plain-language explanation when a pair falls below the threshold.
 */
import { contrastRatio } from "@outfitter/parks/rules/contrast";
import { seedsOf, traceToken } from "@outfitter/parks/rules/tokens";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

import { formatRatio, pairOn } from "./measure";
import type { Pair } from "./measure";
import { modes } from "./model";
import type { Edits, Mode } from "./model";
import type { StateModel } from "./states";
import { inspectorTone } from "./use-measurements";
import type { Readings } from "./use-measurements";

/** WCAG 2 SC 1.4.3, normal-size text. */
export const normalText = 4.5;

export type ContrastCell = {
  state: StateModel;
  mode: Mode;
  pair: Pair;
  opacity: number;
};

export function contrastCells(
  states: readonly StateModel[],
  readings: Readings,
  scope: string,
  liveOpacity: number | undefined
): ContrastCell[] {
  return states.flatMap((state) =>
    modes.flatMap((mode) => {
      const row = readings[`${scope}-${mode}`];
      const background = row?.["--background"];
      const fill = row?.[state.fill];
      const label = row?.[state.label];
      if (!background || !fill || !label) {
        return [];
      }
      const opacity =
        state.key === "disabled" ? (liveOpacity ?? state.opacity ?? 1) : 1;
      return [
        {
          state,
          mode,
          opacity,
          pair: pairOn(
            background,
            fill,
            label,
            opacity,
            state.label.includes("button-solid-ink") ? "screen" : "source-over"
          ),
        },
      ];
    })
  );
}

const black = [0, 0, 0] as const;
const white = [255, 255, 255] as const;

export type Explanation = {
  lines: string[];
  exempt: boolean;
};

export function explain(
  cell: ContrastCell,
  graph: TokenGraph,
  edits: Edits
): Explanation {
  const context = { mode: cell.mode, tone: inspectorTone };
  const drivers = [
    ...new Set([
      ...seedsOf(traceToken(graph, cell.state.fill, context)),
      ...seedsOf(traceToken(graph, cell.state.label, context)),
    ]),
  ];
  const edited = drivers.filter((name) => name in edits);
  const lines = [
    `The label (${cell.state.label}) on the fill (${cell.state.fill}) measures ${formatRatio(cell.pair.ratio)}. Normal-size text needs ${normalText}:1 (WCAG 2, SC 1.4.3).`,
    `The pair reads these seeds: ${drivers.join(", ") || "none"}${edited.length ? `. You changed ${edited.join(", ")}` : ""}.`,
  ];
  if (cell.state.key === "disabled") {
    lines.push(
      `The whole control is drawn at ${Math.round(cell.opacity * 100)}% opacity, so label and fill both blend with the page. SC 1.4.3 does not require contrast for inactive controls; change the opacity only if people must read the disabled label.`
    );
    return { lines, exempt: true };
  }
  if (cell.state.label.includes("button-solid-ink")) {
    lines.push(
      "Solid Button ink is the light theme label at 95% opacity, blended with Screen over the fill. Move the fill darker when this effective label misses the target."
    );
  } else {
    const onBlack = contrastRatio(black, cell.pair.fill);
    const onWhite = contrastRatio(white, cell.pair.fill);
    const better = onBlack >= onWhite ? "black" : "white";
    lines.push(
      `On this fill, black text would measure ${formatRatio(onBlack)} and white ${formatRatio(onWhite)}, so the closest fix is a label nearer ${better}.`
    );
    if (cell.state.label.includes("tone-contrast")) {
      lines.push(
        edits["--brand-foreground"]
          ? "You set --brand-foreground yourself. Choose a value toward the better end, or clear it to let Parks pick a side."
          : "--brand-foreground picks the dark or light end from the lightness of --brand (globals.css). Move --brand further from the middle, or set --brand-foreground explicitly."
      );
    }
  }
  if (cell.state.key === "hover") {
    lines.push(
      cell.state.label.includes("button-solid-ink")
        ? "The solid Button hover is --button-solid-hover, mixed darker from --button-solid. Set --brand-hover-seed to pin it for the brand tone."
        : "The hover fill is --brand-hover, mixed from --brand away from the label. Set --brand-hover-seed to pin it."
    );
  }
  return { lines, exempt: false };
}
