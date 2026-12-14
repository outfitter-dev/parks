"use client";

import type { PresetId } from "@outfitter/parks/lib/theme";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { movedRoles, reachedRoles } from "./affected";
import { blendStops } from "./blends";
import { compareRoles } from "./compare";
import type { CompareWith } from "./compare";
import { contrastCells } from "./contrast";
import { roundTrip } from "./export-view";
import {
  buildGraph,
  defaultPreset,
  editsSource,
  exportCss,
  modes,
  presetIds,
  scopeCss,
  seedValues,
  smallestOverrides,
} from "./model";
import type { Edits, InspectorData } from "./model";
import { readStates } from "./states";
import { traceFor, traceRows } from "./trace-view";
import { inspectorTone, useMeasurements } from "./use-measurements";

/** The traces the page opens: the Button's fill, label, hover and focus ring. */
export const traceTargets = [
  { token: "--color-button-solid", label: "Fill" },
  { token: "--color-button-solid-ink", label: "Label" },
  { token: "--color-button-solid-hover", label: "Hover" },
  { token: "--color-focus-ring", label: "Focus ring" },
] as const;

export const scopeIds = ["edit", "base", "other", "trip"] as const;

export function useInspector(data: InspectorData) {
  const [preset, setPreset] = useState<PresetId>("outfitter");
  const [edits, setEdits] = useState<Edits>({});
  // Bumped whenever edits are replaced wholesale, so seed fields drop drafts.
  const [revision, setRevision] = useState(0);
  const [compareWith, setCompareWith] = useState<CompareWith>("default");
  const live = useRef<HTMLButtonElement>(null);
  const disabled = useRef<HTMLButtonElement>(null);
  const [liveClass, setLiveClass] = useState("");
  const [liveOpacity, setLiveOpacity] = useState<number>();

  const other = presetIds.find((id) => id !== preset) ?? "linear";
  const graphs = useMemo(() => {
    const base = buildGraph(data, preset);
    const edit = buildGraph(data, preset, [editsSource(edits)]);
    const presetSeeds = seedValues(base);
    const editedSeeds = seedValues(edit);
    const overrides = smallestOverrides(presetSeeds, editedSeeds);
    // The export is pasted after styles.css, so it is a delta against the
    // default preset, and its round trip starts from that preset too.
    const exportedSeeds = smallestOverrides(
      seedValues(buildGraph(data, defaultPreset)),
      editedSeeds
    );
    const exported = exportCss(exportedSeeds);
    const trip = buildGraph(data, defaultPreset, [
      { name: "exported.css", text: exported, theme: true },
    ]);
    return {
      base,
      edit,
      other: buildGraph(data, other),
      trip,
      presetSeeds,
      editedSeeds,
      overrides,
      exportedSeeds,
      exported,
    };
  }, [data, preset, other, edits]);

  const css = useMemo(
    () =>
      scopeIds
        .flatMap((id) =>
          modes.map((mode) =>
            scopeCss(`${id}-${mode}`, graphs[id], seedValues(graphs[id]), mode)
          )
        )
        .join("\n"),
    [graphs]
  );

  // The live Button's own classes are the source of truth for its states.
  useLayoutEffect(() => {
    setLiveClass(live.current?.className ?? "");
    const opacity = disabled.current
      ? Number(getComputedStyle(disabled.current).opacity)
      : Number.NaN;
    setLiveOpacity(Number.isFinite(opacity) ? opacity : undefined);
  }, [css]);

  const states = useMemo(
    () => (liveClass ? readStates(liveClass, graphs.edit, inspectorTone) : []),
    [liveClass, graphs.edit]
  );
  const changedSeeds = graphs.overrides.map(([name]) => name);
  const affected = reachedRoles(graphs.edit, changedSeeds);
  const exportReach = reachedRoles(
    graphs.edit,
    graphs.exportedSeeds.map(([name]) => name)
  );
  const traceNames = [
    ...new Set(
      traceTargets.flatMap((target) =>
        traceRows(traceFor(graphs.edit, target.token)).map(
          (row) => row.node.name
        )
      )
    ),
  ];
  const names = [
    ...new Set([
      "--background",
      ...states.flatMap((state) =>
        [state.fill, state.label, state.edge, state.halo].filter(
          (name): name is string => Boolean(name)
        )
      ),
      ...compareRoles,
      ...blendStops.map((stop) => stop.name),
      "--color-button-solid-ink",
      ...affected,
      ...exportReach,
    ]),
  ];
  const { readings, traced } = useMeasurements({
    css,
    scopes: scopeIds.map((id) => ({ id, graph: graphs[id] })),
    names,
    traceNames,
  });

  const changed = new Set([
    ...changedSeeds,
    ...movedRoles([...names, ...traceNames], readings, "base", "edit"),
  ]);
  const cells = contrastCells(states, readings, "edit", liveOpacity);
  const trip = roundTrip(exportReach, readings);

  return {
    preset,
    setPreset: (next: PresetId) => {
      setPreset(next);
      setEdits({});
      setRevision((current) => current + 1);
    },
    other,
    edits,
    revision,
    replaceEdits: (next: Edits) => {
      setEdits(next);
      setRevision((current) => current + 1);
    },
    setEdit: (name: string, value: string | undefined) =>
      setEdits((current) => {
        const rest = Object.fromEntries(
          Object.entries(current).filter(([key]) => key !== name)
        );
        return value === undefined ? rest : { ...rest, [name]: value };
      }),
    compareWith,
    setCompareWith,
    live,
    disabled,
    graphs,
    css,
    states,
    cells,
    changedSeeds,
    changed,
    readings,
    traced,
    trip,
  };
}
