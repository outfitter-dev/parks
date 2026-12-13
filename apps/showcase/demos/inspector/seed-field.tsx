"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
import { useState } from "react";

import type { Edits } from "./model";

export type Kind = "color" | "number";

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

export function SeedField({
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
