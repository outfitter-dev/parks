"use client";

import { Badge } from "@outfitter/parks/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@outfitter/parks/components/table";

import { CodeBlock } from "../surfaces/parts";
import { agree } from "./measure";
import type { Measured } from "./measure";
import { modes } from "./model";
import { Swatch } from "./swatch";
import type { Readings } from "./use-measurements";

export type RoundTrip = {
  name: string;
  matches: boolean;
};

/** Compare every role the export reaches between the edited and re-parsed scopes. */
export function roundTrip(
  names: readonly string[],
  readings: Readings
): RoundTrip[] {
  return names.flatMap((name) => {
    const pairs = modes.map((mode) => [
      readings[`edit-${mode}`]?.[name],
      readings[`trip-${mode}`]?.[name],
    ]);
    if (pairs.every(([one, two]) => !one && !two)) {
      return [];
    }
    const matches = pairs.every(([one, two]) =>
      one && two ? agree(one, two) : one === two
    );
    return [{ name, matches }];
  });
}

function label(color: Measured | null | undefined): string {
  if (!color) {
    return "none";
  }
  return color.alpha < 1
    ? `${color.hex} · ${Math.round(color.alpha * 100)}%`
    : color.hex;
}

function tripSummary(total: number, failed: number): string {
  if (total === 0) {
    return "Round trip: no roles to compare.";
  }
  return failed === 0
    ? `Round trip: all ${total} affected roles measure the same in light and dark.`
    : `Round trip: ${failed} of ${total} affected roles differ.`;
}

export function ExportView({
  css,
  overrides,
  presetName,
  fromPreset,
  rows,
  readings,
}: {
  css: string;
  overrides: number;
  presetName: string;
  fromPreset: boolean;
  rows: readonly RoundTrip[];
  readings: Readings;
}) {
  const failed = rows.filter((row) => !row.matches);
  return (
    <div className="grid grid-cols-1 gap-4" data-export={css}>
      <CodeBlock code={css} label="theme-overrides.css" language="css" />
      <p className="text-sm">
        {overrides === 0
          ? "Nothing to export yet: every seed matches the Outfitter defaults."
          : `${overrides} ${overrides === 1 ? "seed differs" : "seeds differ"} from the Outfitter defaults that styles.css ships, so the block sets only ${overrides === 1 ? "that one" : "those"}${fromPreset ? `, including the ${presetName} preset's own seeds` : ""}. Paste it after styles.css and nothing else is needed.`}
      </p>
      <div className="grid grid-cols-1 gap-2">
        <p
          className="text-sm"
          role="status"
          data-round-trip={failed.length ? "differ" : "match"}
        >
          {tripSummary(rows.length, failed.length)}
        </p>
        <p className="text-muted-foreground text-sm">
          The block above is parsed again with parseTokenGraph on top of the
          Outfitter defaults, the same order as pasting it after styles.css,
          applied to a fresh scope beside the edited preview, and every role it
          reaches is measured in both. A match is within one sRGB step per
          channel.
        </p>
      </div>
      {rows.length ? (
        <Table aria-label="Round trip of the exported CSS" className="min-w-xl">
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              {modes.map((mode) => (
                <TableHead key={mode}>
                  {`${mode === "light" ? "Light" : "Dark"}: edited, then re-parsed`}
                </TableHead>
              ))}
              <TableHead>Result</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.name}
                data-trip-role={row.name}
                data-matches={row.matches ? "" : undefined}
              >
                <TableCell className="font-mono text-xs">{row.name}</TableCell>
                {modes.map((mode) => (
                  <TableCell key={mode}>
                    <span className="inline-flex items-center gap-1">
                      <Swatch
                        color={readings[`edit-${mode}`]?.[row.name]}
                        label={`edited, ${mode}`}
                      />
                      <Swatch
                        color={readings[`trip-${mode}`]?.[row.name]}
                        label={`re-parsed, ${mode}`}
                      />
                      <span className="font-mono text-xs">
                        {label(readings[`trip-${mode}`]?.[row.name])}
                      </span>
                    </span>
                  </TableCell>
                ))}
                <TableCell>
                  {row.matches ? (
                    <Badge tone="success" size="sm">
                      match
                    </Badge>
                  ) : (
                    <Badge tone="destructive" variant="solid" size="sm">
                      differs
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </div>
  );
}
