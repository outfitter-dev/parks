"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@outfitter/parks/components/table";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import { useId } from "react";

import { agree } from "./measure";
import { modes } from "./model";
import { ComponentSample, ScopePanel } from "./preview";
import { ColorValue } from "./swatch";
import type { Readings } from "./use-measurements";

export type CompareWith = "default" | "preset";

/** The roles worth reading side by side: brand, primary, focus and page. */
export const compareRoles = [
  "--brand",
  "--brand-foreground",
  "--brand-hover",
  "--primary",
  "--primary-foreground",
  "--ring",
  "--background",
  "--foreground",
] as const;

export function Compare({
  value,
  onValueChange,
  readings,
  presetName,
  otherName,
}: {
  value: CompareWith;
  onValueChange: (next: CompareWith) => void;
  readings: Readings;
  presetName: string;
  otherName: string;
}) {
  const labelId = useId();
  const [left, right] =
    value === "default"
      ? (["base", "edit"] as const)
      : (["base", "other"] as const);
  const names = {
    base: `${presetName} as shipped`,
    edit: "your edits",
    other: `${otherName} as shipped`,
  };
  return (
    <div className="grid grid-cols-1 gap-4" data-compare={value}>
      <div className="flex flex-wrap items-center gap-3">
        <span id={labelId} className="text-sm font-medium">
          Compare
        </span>
        <ToggleGroup
          aria-labelledby={labelId}
          size="sm"
          deselectable={false}
          value={[value]}
          onValueChange={([picked]) => {
            if (picked === "default" || picked === "preset") {
              onValueChange(picked);
            }
          }}
        >
          <ToggleGroupItem value="default">Edits vs default</ToggleGroupItem>
          <ToggleGroupItem value="preset">{`vs ${otherName}`}</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {modes.flatMap((mode) =>
          [left, right].map((scope) => (
            <ScopePanel
              key={`${scope}-${mode}`}
              scope={scope}
              mode={mode}
              title={`${names[scope]}, ${mode}`}
            >
              <ComponentSample id={`${names[scope]} ${mode}`} />
            </ScopePanel>
          ))
        )}
      </div>
      <Table aria-label="Roles compared" className="min-w-3xl">
        <TableHeader>
          <TableRow>
            <TableHead>Role</TableHead>
            {modes.flatMap((mode) =>
              [left, right].map((scope) => (
                <TableHead key={`${scope}-${mode}`}>
                  {`${names[scope]}, ${mode}`}
                </TableHead>
              ))
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {compareRoles.map((name) => {
            const differs = modes.some((mode) => {
              const one = readings[`${left}-${mode}`]?.[name];
              const two = readings[`${right}-${mode}`]?.[name];
              return Boolean(one && two && !agree(one, two));
            });
            return (
              <TableRow
                key={name}
                data-compare-role={name}
                data-differs={differs ? "" : undefined}
              >
                <TableCell className="font-mono text-xs">
                  {name}
                  {differs ? (
                    <span className="text-muted-foreground block font-sans">
                      differs
                    </span>
                  ) : null}
                </TableCell>
                {modes.flatMap((mode) =>
                  [left, right].map((scope) => (
                    <TableCell key={`${scope}-${mode}`}>
                      <ColorValue
                        detail={false}
                        color={readings[`${scope}-${mode}`]?.[name]}
                      />
                    </TableCell>
                  ))
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
