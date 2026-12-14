"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { cn } from "@outfitter/parks/lib/utils";

import type { Measured } from "./measure";

/** A measured colour, painted from the value the browser reported. */
export function Swatch({
  color,
  className,
  label,
}: {
  color: Measured | null | undefined;
  className?: string;
  label?: string;
}) {
  return (
    <span
      aria-hidden="true"
      title={label}
      className={cn(
        "ring-border-strong inline-block size-5 shrink-0 rounded-sm ring-1 ring-inset",
        color ? undefined : "bg-fill-subtle",
        className
      )}
      style={color ? { backgroundColor: color.css } : undefined}
    />
  );
}

export function ColorValue({
  color,
  mode,
  detail = true,
}: {
  color: Measured | null | undefined;
  mode?: string;
  detail?: boolean;
}) {
  if (!color) {
    return (
      <span className="text-muted-foreground text-xs">
        {mode ? `${mode}: ` : ""}not a colour
      </span>
    );
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Swatch color={color} />
      <span className="min-w-0 font-mono text-xs leading-tight">
        <span className="block">
          {mode ? <span className="text-muted-foreground">{mode} </span> : null}
          {color.hex}
          {color.alpha < 1 ? ` · ${Math.round(color.alpha * 100)}%` : ""}
        </span>
        {detail ? (
          <span className="text-muted-foreground block wrap-anywhere">
            {color.oklch}
          </span>
        ) : null}
      </span>
    </span>
  );
}

export type ValueKind = "seed" | "override" | "derived" | "palette";

const kindTones = {
  seed: "brand",
  override: "warning",
  derived: "neutral",
  palette: "info",
} as const;

export function KindBadge({ kind }: { kind: ValueKind }) {
  return (
    <Badge tone={kindTones[kind]} size="sm">
      {kind}
    </Badge>
  );
}
