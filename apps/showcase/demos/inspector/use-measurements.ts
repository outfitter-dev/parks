"use client";

import { definitionFor } from "@outfitter/parks/rules/tokens";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";
import { useLayoutEffect, useState } from "react";

import { probe } from "./measure";
import type { Measured } from "./measure";
import { expand, modes } from "./model";
import type { Mode } from "./model";

export const inspectorTone = "brand";

export type ScopeSpec = { id: string; graph: TokenGraph };

/** scope id (with mode) → role → measured colour, or null when not a colour. */
export type Readings = Record<string, Record<string, Measured | null>>;

/**
 * How to paint a role on a probe. Tailwind inlines `@theme inline` roles
 * into the class (bg-tone reads var(--tone) directly), so those properties
 * do not exist at runtime and the probe uses their one-hop value instead.
 */
export function roleExpression(
  graph: TokenGraph,
  name: string,
  mode: Mode
): string {
  const definition = definitionFor(graph, name, {
    mode,
    tone: inspectorTone,
  });
  return definition?.scope === "@theme inline"
    ? definition.value
    : `var(${name})`;
}

export function scopeElement(id: string): Element | null {
  return document.querySelector(`[data-inspector-measure="${id}"]`);
}

/**
 * Measure roles in every scope after the scope CSS commits, before paint.
 * `traced` holds the same roles painted with the trace expanded to literal
 * values, for the trace/browser agreement check in the edited scope.
 */
export function useMeasurements({
  css,
  scopes,
  names,
  traceNames,
}: {
  css: string;
  scopes: readonly ScopeSpec[];
  names: readonly string[];
  traceNames: readonly string[];
}) {
  const [state, setState] = useState<{
    readings: Readings;
    traced: Readings;
  }>({ readings: {}, traced: {} });
  const key = `${css}\n${names.join(",")}\n${traceNames.join(",")}`;

  useLayoutEffect(() => {
    const readings: Readings = {};
    const traced: Readings = {};
    for (const scope of scopes) {
      for (const mode of modes) {
        const id = `${scope.id}-${mode}`;
        const element = scopeElement(id);
        if (!element) {
          continue;
        }
        const row: Record<string, Measured | null> = {};
        for (const name of new Set([...names, ...traceNames])) {
          row[name] =
            probe(
              element,
              roleExpression(scope.graph, name, mode),
              inspectorTone
            ) ?? null;
        }
        readings[id] = row;
        if (scope.id === "edit") {
          const expanded: Record<string, Measured | null> = {};
          for (const name of traceNames) {
            const definition = definitionFor(scope.graph, name, {
              mode,
              tone: inspectorTone,
            });
            expanded[name] = definition
              ? (probe(
                  element,
                  expand(scope.graph, definition.value, {
                    mode,
                    tone: inspectorTone,
                  }),
                  inspectorTone
                ) ?? null)
              : null;
          }
          traced[id] = expanded;
        }
      }
    }
    setState({ readings, traced });
    // The key captures every input that changes what is measured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
}
