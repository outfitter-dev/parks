"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import { Label } from "@outfitter/parks/components/label";
import { cn } from "@outfitter/parks/lib/utils";
import { ArrowRightIcon } from "@solar-icons/react/linear/arrow-right";
import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { useState } from "react";
import type { ReactNode } from "react";

import { ButtonInspector } from "./button-inspector";
import { Specimen } from "./kit";

/*
 * Before and after the optical spacing model (PARK-8, PARK-10). "Before"
 * re-applies the old spacing as important overrides on today's components,
 * so the two columns differ only in spacing, never in colour or type. Delete
 * this page, and the old values with it, once the model has settled.
 */

const buttonSizes = ["xs", "sm", "default", "lg"] as const;
type ButtonSize = (typeof buttonSizes)[number];

const buttonHeights: Record<Exclude<ButtonSize, "default">, number> = {
  xs: 24,
  sm: 28,
  lg: 36,
};

/** The old button spacing: padding 2px inside the end radius, 12/14/16/16 glyphs, 4/4/6/6 gaps, a 14px lg label. */
const oldButton: Record<ButtonSize, string> = {
  xs: "gap-1! [--size-glyph:--spacing(3)]!",
  sm: "gap-1! [--size-glyph:--spacing(3.5)]!",
  default: "gap-1.5! [--size-glyph:--spacing(4)]!",
  lg: "gap-1.5! text-sm! [--size-glyph:--spacing(4)]!",
};
const oldButtonPadding =
  "px-[max(--spacing(2),calc(var(--button-r)-2px))]! has-data-[icon=inline-start]:ps-[calc(var(--glyph-inset)-1px)]! has-data-[icon=inline-end]:pe-[calc(var(--glyph-inset)-1px)]!";
const oldIconButton: Record<ButtonSize, string> = {
  xs: "[--size-glyph:--spacing(3)]!",
  sm: "[--size-glyph:--spacing(3.5)]!",
  default: "[--size-glyph:--spacing(4)]!",
  lg: "[--size-glyph:--spacing(4)]!",
};
const iconSize = {
  xs: "icon-xs",
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
} as const satisfies Record<ButtonSize, string>;

const badgeSizes = ["xs", "sm", "default", "lg"] as const;
type BadgeSize = (typeof badgeSizes)[number];
type BadgeLead = "none" | "dot" | "icon" | "end";

/** The old badge spacing: 4/6/6/8 text padding, an 18px sm, 2px less lead inset, an 8px trailing end after a mark. */
function oldBadge(size: BadgeSize, shape: "rect" | "pill", lead: BadgeLead) {
  const padding = {
    xs: "px-1!",
    sm: "px-1.5!",
    default: "px-1.5!",
    lg: "px-2!",
  }[size];
  const dotGap =
    size === "xs"
      ? "[--badge-gap:--spacing(1)]!"
      : "[--badge-gap:--spacing(1.5)]!";
  const gap =
    size === "xs"
      ? "[--badge-gap:--spacing(0.5)]!"
      : "[--badge-gap:--spacing(1)]!";
  return cn(
    padding,
    size === "sm" && "[--badge-h:--spacing(4.5)]!",
    lead === "dot" ? dotGap : gap,
    lead === "dot" || lead === "icon" ? "pe-2!" : null,
    lead === "dot" && shape === "rect"
      ? "ps-[calc(var(--badge-gap)-1px)]!"
      : null,
    (lead === "dot" && shape === "pill") || lead === "icon"
      ? "ps-(--badge-lead-inset)!"
      : null,
    lead === "end" ? "pe-1.5!" : null
  );
}

function Pair({
  label,
  before,
  after,
}: {
  label: string;
  before: ReactNode;
  after: ReactNode;
}) {
  return (
    <div className="contents">
      <div className="text-muted-foreground self-center text-xs">{label}</div>
      <div className="flex flex-wrap items-center gap-2">{before}</div>
      <div className="flex flex-wrap items-center gap-2">{after}</div>
    </div>
  );
}

function Columns({ children }: { children: ReactNode }) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="grid min-w-max grid-cols-[auto_1fr_1fr] gap-x-6 gap-y-3">
        <div />
        <div className="text-xs font-medium">Before</div>
        <div className="text-xs font-medium">After</div>
        {children}
      </div>
    </div>
  );
}

function ButtonRow({
  size,
  shape,
  old,
  compact,
}: {
  size: ButtonSize;
  shape: "pill" | "rect";
  old: boolean;
  compact: boolean;
}) {
  const extra = old ? cn(oldButton[size], oldButtonPadding) : undefined;
  const density = compact && !old ? "compact" : "default";
  return (
    <>
      <Button size={size} shape={shape} density={density} className={extra}>
        Deploy
      </Button>
      <Button
        size={size}
        shape={shape}
        density={density}
        variant="outline"
        className={extra}
      >
        <PenIcon data-icon="inline-start" />
        Edit
      </Button>
      <Button
        size={size}
        shape={shape}
        density={density}
        variant="secondary"
        className={extra}
      >
        Continue
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
      <Button
        size={iconSize[size]}
        shape={shape}
        variant="outline"
        aria-label="Edit"
        className={old ? oldIconButton[size] : undefined}
      >
        <PenIcon />
      </Button>
    </>
  );
}

function ButtonComparison() {
  const [compact, setCompact] = useState(false);
  return (
    <Specimen
      title="Buttons"
      note="Before: padding 2px inside the end radius, 12/14/16/16px glyphs, 4/4/6/6px gaps, a 14px lg label. After: the label's end space is the air around its capitals, glyphs are 16/16/20/24px, the gap is 0.6 of the glyph's inset, and lg labels are 16px. Turn on Inspect to read the numbers."
    >
      <div className="flex w-full flex-col gap-6">
        <Label className="flex items-center gap-2 text-xs font-normal">
          <Checkbox
            checked={compact}
            onCheckedChange={(checked) => setCompact(checked === true)}
          />
          Show the after column at compact density
        </Label>
        {(["pill", "rect"] as const).map((shape) => (
          <div key={shape} className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">
              {shape === "pill" ? "Pill" : "Rounded rectangle"}
            </h3>
            <Columns>
              {buttonSizes.map((size) => (
                <Pair
                  key={size}
                  label={
                    size === "default"
                      ? "default · control height"
                      : `${size} · ${buttonHeights[size]}px`
                  }
                  before={
                    <ButtonRow size={size} shape={shape} old compact={false} />
                  }
                  after={
                    <ButtonRow
                      size={size}
                      shape={shape}
                      old={false}
                      compact={compact}
                    />
                  }
                />
              ))}
            </Columns>
          </div>
        ))}
      </div>
    </Specimen>
  );
}

function BadgeRow({
  size,
  shape,
  old,
}: {
  size: BadgeSize;
  shape: "pill" | "rect";
  old: boolean;
}) {
  const extra = (lead: BadgeLead) =>
    old ? oldBadge(size, shape, lead) : undefined;
  return (
    <>
      <Badge size={size} shape={shape} className={extra("none")}>
        Yosemite
      </Badge>
      <Badge
        size={size}
        shape={shape}
        tone="success"
        dot
        className={extra("dot")}
      >
        Passing
      </Badge>
      <Badge
        size={size}
        shape={shape}
        tone="info"
        variant="outline"
        icon={<CheckCircleIcon />}
        className={extra("icon")}
      >
        Verified
      </Badge>
      <Badge
        size={size}
        shape={shape}
        variant="surface"
        className={extra("end")}
      >
        Muir
        <ArrowRightIcon data-icon="inline-end" />
      </Badge>
      {old ? null : (
        <Badge
          size={size}
          shape={shape}
          variant="outline"
          onDismiss={() => null}
        >
          Denali
        </Badge>
      )}
    </>
  );
}

function BadgeComparison() {
  return (
    <Specimen
      title="Badges"
      note="Before: 4/6/6/8px text padding, an 18px sm, 4/6/6px dot gaps, marks 1px further in, and 8px after a mark. After: 16/20/20/24px heights, text padding from the same model as buttons, dot gaps of 4/6/8px, and an icon's gap equal to its inset. The removable badge is new."
    >
      <div className="flex w-full flex-col gap-6">
        {(["rect", "pill"] as const).map((shape) => (
          <div key={shape} className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">
              {shape === "pill" ? "Pill" : "Rounded rectangle"}
            </h3>
            <Columns>
              {badgeSizes.map((size) => (
                <Pair
                  key={size}
                  label={size}
                  before={<BadgeRow size={size} shape={shape} old />}
                  after={<BadgeRow size={size} shape={shape} old={false} />}
                />
              ))}
            </Columns>
          </div>
        ))}
      </div>
    </Specimen>
  );
}

export function SpacingDemo() {
  return (
    <>
      {/* The inspector reads buttons only, so badges sit outside it. */}
      <ButtonInspector>
        <ButtonComparison />
      </ButtonInspector>
      <BadgeComparison />
    </>
  );
}
