"use client";

import { Button } from "@outfitter/parks/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@outfitter/parks/components/collapsible";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@outfitter/parks/components/field";
import { GroupLabel } from "@outfitter/parks/components/group-label";
import { Input } from "@outfitter/parks/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@outfitter/parks/components/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import {
  isPaletteName,
  paletteNames,
  steps,
} from "@outfitter/parks/lib/palette";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { useState } from "react";

import type { Edits } from "./model";

/** The custom-brand cases PARK-105 checks (scripts/check-brand-hover.ts). */
const brandOnPrimary = {
  "--primary-seed": "var(--brand)",
  "--primary-foreground-seed": "var(--brand-foreground)",
  "--primary-hover-seed": "var(--brand-hover)",
};
export const brandCases: { label: string; edits: Edits }[] = [
  ...[
    { brand: "#666666" },
    { brand: "#6357aa" },
    { brand: "#facc15" },
    { brand: "#f8f8f8", foreground: "#707070" },
    { brand: "#181818", foreground: "#888888" },
  ].map(({ brand, foreground }) => ({
    label: foreground ? `${brand} / ${foreground}` : brand,
    edits: {
      "--brand": brand,
      ...(foreground ? { "--brand-foreground": foreground } : {}),
      ...brandOnPrimary,
    },
  })),
  {
    label: "#666666, hover #222222",
    edits: {
      "--brand": "#666666",
      "--brand-hover-seed": "#222222",
      ...brandOnPrimary,
    },
  },
];

type Kind = "color" | "number";

function describe(edited: boolean, preset: string | undefined): string {
  if (edited) {
    return preset ? `edited · preset ${preset}` : "edited · preset derives it";
  }
  return preset ? "as the preset sets it" : "not set: globals.css derives it";
}

function valid(kind: Kind, value: string): boolean {
  return kind === "number"
    ? value.trim() !== "" && Number.isFinite(Number(value))
    : CSS.supports("color", value);
}

function SeedField({
  name,
  kind,
  edits,
  current,
  onChange,
}: {
  name: string;
  kind: Kind;
  edits: Edits;
  current: string | undefined;
  onChange: (name: string, value: string | undefined) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? edits[name] ?? "";
  const invalid = draft !== null;
  return (
    <Field
      invalid={invalid}
      data-seed={name}
      data-edited={name in edits ? "" : undefined}
    >
      <FieldLabel className="font-mono text-xs">{name}</FieldLabel>
      <Input
        size="sm"
        value={value}
        placeholder={current ?? "derived"}
        spellCheck={false}
        autoComplete="off"
        onValueChange={(next) => {
          if (next.trim() === "") {
            setDraft(null);
            onChange(name, undefined);
          } else if (valid(kind, next)) {
            setDraft(null);
            onChange(name, next.trim());
          } else {
            setDraft(next);
          }
        }}
      />
      {invalid ? (
        <FieldError>
          {kind === "number" ? "Enter a number." : "Enter a CSS colour."}
        </FieldError>
      ) : (
        <FieldDescription className="text-xs wrap-anywhere">
          {describe(name in edits, current)}
        </FieldDescription>
      )}
    </Field>
  );
}

const brandSteps = steps.map((step) => `--color-brand-${step}`);

function paletteOf(seeds: ReadonlyMap<string, string>): string {
  return (
    /--color-([\w-]+)-500\)/u.exec(seeds.get("--color-brand-500") ?? "")?.[1] ??
    "custom"
  );
}

export function SeedEditor({
  edits,
  presetSeeds,
  editedSeeds,
  onChange,
  onReplace,
}: {
  edits: Edits;
  presetSeeds: ReadonlyMap<string, string>;
  editedSeeds: ReadonlyMap<string, string>;
  onChange: (name: string, value: string | undefined) => void;
  onReplace: (next: Edits) => void;
}) {
  const field = (name: string, kind: Kind = "color") => (
    <SeedField
      key={name}
      name={name}
      kind={kind}
      edits={edits}
      current={presetSeeds.get(name)}
      onChange={onChange}
    />
  );
  const palette = paletteOf(editedSeeds);
  const primary =
    editedSeeds.get("--primary-seed") === "var(--brand)" ? "brand" : "ink";
  const presetPrimary = presetSeeds.has("--primary-seed") ? "brand" : "ink";
  return (
    <div className="grid grid-cols-1 gap-6">
      <section
        aria-labelledby="park-105-cases"
        className="grid grid-cols-1 gap-2"
      >
        <GroupLabel id="park-105-cases">
          Custom brand cases (PARK-105)
        </GroupLabel>
        <div className="flex flex-wrap gap-2">
          {brandCases.map((entry) => (
            <Button
              key={entry.label}
              type="button"
              variant="secondary"
              size="sm"
              data-brand-case={entry.label}
              onClick={() => onReplace(entry.edits)}
            >
              {entry.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={Object.keys(edits).length === 0}
            onClick={() => onReplace({})}
          >
            Reset to preset
          </Button>
        </div>
      </section>

      <section aria-labelledby="brand-seeds" className="grid grid-cols-1 gap-3">
        <GroupLabel id="brand-seeds">Brand</GroupLabel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel>Brand palette</FieldLabel>
            <Select
              items={paletteNames.map((name) => ({ value: name, label: name }))}
              value={palette}
              onValueChange={(next) => {
                if (typeof next !== "string" || !isPaletteName(next)) {
                  return;
                }
                const rest = Object.fromEntries(
                  Object.entries(edits).filter(
                    ([name]) => !brandSteps.includes(name)
                  )
                );
                const moved = Object.fromEntries(
                  steps.map((step) => [
                    `--color-brand-${step}`,
                    `var(--color-${next}-${step})`,
                  ])
                );
                const same = brandSteps.every(
                  (name) => presetSeeds.get(name) === moved[name]
                );
                onReplace(same ? rest : { ...rest, ...moved });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {paletteNames.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>
              Points all eleven brand steps at one palette.
            </FieldDescription>
          </Field>
          <div className="grid content-start gap-2">
            <span id="primary-seed-label" className="text-sm font-medium">
              Primary
            </span>
            <ToggleGroup
              aria-labelledby="primary-seed-label"
              size="sm"
              deselectable={false}
              value={[primary]}
              onValueChange={([next]) => {
                const rest = Object.fromEntries(
                  Object.entries(edits).filter(
                    ([name]) => !name.startsWith("--primary")
                  )
                );
                if (next === presetPrimary) {
                  onReplace(rest);
                } else if (next === "brand") {
                  onReplace({ ...rest, ...brandOnPrimary });
                } else if (next === "ink") {
                  onReplace({
                    ...rest,
                    "--primary-seed": "initial",
                    "--primary-foreground-seed": "initial",
                    "--primary-hover-seed": "initial",
                  });
                }
              }}
            >
              <ToggleGroupItem value="ink">Ink</ToggleGroupItem>
              <ToggleGroupItem value="brand">Brand</ToggleGroupItem>
            </ToggleGroup>
            <p className="text-muted-foreground text-sm">
              Brand sets the three --primary-*-seed values.
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {field("--brand")}
          {field("--brand-foreground")}
          {field("--brand-hover-seed")}
        </div>
        <Collapsible>
          <CollapsibleTrigger
            render={
              <Button variant="ghost" size="sm" className="group/trigger" />
            }
          >
            All eleven brand steps
            <AltArrowDownIcon
              data-icon="inline-end"
              className="transition-transform group-aria-expanded/trigger:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {brandSteps.map((name) => field(name))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </section>

      <section
        aria-labelledby="neutral-seeds"
        className="grid grid-cols-1 gap-3"
      >
        <GroupLabel id="neutral-seeds">Neutrals</GroupLabel>
        <div className="grid gap-3 sm:grid-cols-3">
          {field("--neutral-hue", "number")}
          {field("--neutral-tint", "number")}
          {field("--border-strength", "number")}
        </div>
      </section>
    </div>
  );
}
