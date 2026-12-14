"use client";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@outfitter/parks/components/alert";
import { Prose } from "@outfitter/parks/components/prose";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

import { explain, normalText } from "./contrast";
import type { ContrastCell, Explanation } from "./contrast";
import { formatRatio } from "./measure";
import type { Edits } from "./model";
import { stateLabels } from "./states";

const exceptionsLink =
  "https://github.com/outfitter-dev/parks/blob/main/packages/parks/README.md#intentional-contrast-exceptions";

type Group = { note: Explanation; cells: ContrastCell[] };

/** Failing cells that share a pair, and so the same advice, become one note. */
function groupFailures(
  cells: readonly ContrastCell[],
  graph: TokenGraph,
  edits: Edits
): Group[] {
  const groups = new Map<string, Group>();
  for (const cell of cells) {
    if (cell.pair.ratio >= normalText) {
      continue;
    }
    const note = explain(cell, graph, edits);
    const key = `${note.exempt}|${note.lines.join("|")}`;
    const group = groups.get(key);
    if (group) {
      group.cells.push(cell);
    } else {
      groups.set(key, { note, cells: [cell] });
    }
  }
  return [...groups.values()];
}

export function ContrastNotes({
  cells,
  graph,
  edits,
}: {
  cells: readonly ContrastCell[];
  graph: TokenGraph;
  edits: Edits;
}) {
  const groups = groupFailures(cells, graph, edits);
  return (
    <div className="grid grid-cols-1 gap-3" data-contrast-notes="">
      {groups.map(({ note, cells: members }) => {
        const first = members[0];
        if (!first) {
          return null;
        }
        const states = [
          ...new Set(members.map((cell) => stateLabels[cell.state.key])),
        ];
        const modes = [...new Set(members.map((cell) => cell.mode))];
        return (
          <Alert
            key={members
              .map((cell) => `${cell.state.key}-${cell.mode}`)
              .join(" ")}
            tone={note.exempt ? "neutral" : "destructive"}
            data-contrast-fail={members
              .map((cell) => `${cell.state.key}-${cell.mode}`)
              .join(" ")}
          >
            <AlertTitle>
              {`${states.join(", ")} · ${modes.join(" and ")}: ${formatRatio(first.pair.ratio)}, below ${normalText}:1`}
            </AlertTitle>
            <AlertDescription>
              {note.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {note.exempt ? (
                <Prose size="sm">
                  <p>
                    To record this as intended, list the pair in a{" "}
                    <a href={exceptionsLink}>contrast exceptions file</a>, as
                    PARK-104 does.
                  </p>
                </Prose>
              ) : null}
            </AlertDescription>
          </Alert>
        );
      })}
      <p className="text-muted-foreground text-sm">
        Ratios are label on fill, from measured flat colours composited over the
        page background. A pass here is a measurement of these pairs only, not a
        claim that the control is accessible.
      </p>
    </div>
  );
}
