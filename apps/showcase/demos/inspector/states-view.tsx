"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { InlineCode } from "@outfitter/parks/components/inline-code";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@outfitter/parks/components/table";

import { normalText } from "./contrast";
import type { ContrastCell } from "./contrast";
import { formatRatio } from "./measure";
import type { Pair } from "./measure";
import { modes } from "./model";
import { stateLabels } from "./states";
import type { StateModel } from "./states";

const methods: Record<StateModel["key"], string> = {
  resting: "live element and probe",
  hover: "probe with the hover role",
  focus: "probe with the focus roles",
  pressed: "classes only",
  invalid: "probe with the invalid roles",
  disabled: "probe, opacity read from the live element",
};

/** A label on its fill, painted with the measured, composited colours. */
function Chip({ pair }: { pair: Pair }) {
  return (
    <span
      aria-hidden="true"
      className="ring-border-muted inline-flex h-6 items-center rounded-sm px-2 text-xs font-medium ring-1"
      style={{
        backgroundColor: `rgb(${pair.fill.join(" ")})`,
        color: `rgb(${pair.label.join(" ")})`,
      }}
    >
      Continue
    </span>
  );
}

function Ratio({ ratio }: { ratio: number }) {
  return (
    <Badge tone={ratio >= normalText ? "neutral" : "destructive"} size="sm">
      {ratio >= normalText ? "" : "below "}
      {formatRatio(ratio)}
    </Badge>
  );
}

export function StatesView({
  states,
  cells,
}: {
  states: readonly StateModel[];
  cells: readonly ContrastCell[];
}) {
  return (
    <Table aria-label="Solid brand Button states" className="min-w-2xl">
      <TableHeader>
        <TableRow>
          <TableHead>State</TableHead>
          <TableHead>Classes</TableHead>
          <TableHead>Roles</TableHead>
          {modes.map((mode) => (
            <TableHead key={mode} className="capitalize">
              {mode}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {states.map((state) => (
          <TableRow key={state.key} data-state-row={state.key}>
            <TableCell className="align-top">
              <span className="block font-medium">
                {stateLabels[state.key]}
              </span>
              <span className="text-muted-foreground block text-xs">
                {methods[state.key]}
              </span>
            </TableCell>
            <TableCell className="max-w-64 align-top whitespace-normal">
              {state.classes.length ? (
                <span className="flex flex-wrap gap-1">
                  {state.classes.map((entry) => (
                    <InlineCode key={entry.className} className="wrap-anywhere">
                      {entry.className}
                    </InlineCode>
                  ))}
                </span>
              ) : (
                <span className="text-muted-foreground text-xs">
                  No class of its own
                </span>
              )}
              {state.key === "pressed" ? (
                <span className="text-muted-foreground mt-1 block text-xs">
                  No colour class; a solid Button keeps its resting colours.
                </span>
              ) : null}
            </TableCell>
            <TableCell className="align-top font-mono text-xs whitespace-normal">
              <span className="block">fill {state.fill}</span>
              <span className="block">label {state.label}</span>
              {state.edge ? (
                <span className="block">edge {state.edge}</span>
              ) : null}
              {state.halo ? (
                <span className="block">halo {state.halo}</span>
              ) : null}
            </TableCell>
            {modes.map((mode) => {
              const cell = cells.find(
                (entry) => entry.state.key === state.key && entry.mode === mode
              );
              return (
                <TableCell
                  key={mode}
                  className="align-top"
                  data-contrast={cell ? cell.pair.ratio.toFixed(2) : undefined}
                >
                  {cell ? (
                    <span className="flex flex-col items-start gap-1">
                      <Chip pair={cell.pair} />
                      <Ratio ratio={cell.pair.ratio} />
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-xs">
                      Measuring
                    </span>
                  )}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
