"use client";

import {
  ProgressIndicator as ProgressIndicatorPrimitive,
  ProgressLabel as ProgressLabelPrimitive,
  Progress as ProgressRoot,
  ProgressTrack as ProgressTrackPrimitive,
  ProgressValue as ProgressValuePrimitive,
} from "@ui-sdk/react/progress";
import type { ComponentProps, ReactNode } from "react";

import { isTone } from "#lib/tone";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

/*
 * shadcn's Progress, with two additions:
 *
 * - `segments` draws counted steps (3 of 5) as separate segments instead
 *   of one bar. `true` makes one segment per step up to `max`; a number
 *   sets the count.
 * - `showValue` puts the formatted value at the end of the bar's line.
 *
 * `tone` colours the filled part (#lib/tone); neutral fills with the
 * primary. Labels and values as children keep shadcn's layout: they wrap
 * above a full-width bar.
 */
type ProgressProps = Omit<ComponentProps<typeof ProgressRoot>, "children"> & {
  children?: ReactNode;
  tone?: Tone;
  segments?: boolean | number;
  showValue?: boolean;
};

function Progress({
  className,
  children,
  value,
  min = 0,
  max = 100,
  tone,
  segments,
  showValue,
  format,
  getValueLabel,
  ...props
}: ProgressProps) {
  const requested = segments === true ? max - min : segments;
  const count =
    typeof requested === "number" && Number.isFinite(requested)
      ? Math.floor(requested)
      : 0;
  const determinate = value !== null && value !== undefined;
  const inline = showValue && determinate;
  const counted = count > 0 && format === undefined;
  const clamp = (current: number) => Math.min(Math.max(current, min), max);
  return (
    <ProgressRoot
      value={value}
      min={min}
      max={max}
      format={counted ? (current) => `${clamp(current)}/${max}` : format}
      getValueLabel={
        getValueLabel ??
        (counted && determinate
          ? (current) => (current === null ? "" : `${clamp(current)} of ${max}`)
          : undefined)
      }
      data-slot="progress"
      data-tone={isTone(tone) ? tone : "neutral"}
      data-inline={inline ? "" : undefined}
      className={cnState(
        "flex flex-wrap gap-3 data-inline:flex-nowrap data-inline:items-center data-inline:gap-2",
        className
      )}
      {...props}
    >
      {children}
      <ProgressTrack
        className={
          count > 0 && determinate ? "gap-0.5 bg-transparent" : undefined
        }
      >
        {({ percent }) => {
          if (count <= 0 || percent === null) {
            return <ProgressIndicator />;
          }
          const filled = Math.round((percent / 100) * count);
          return Array.from({ length: count }, (_, index) => (
            <span
              key={index}
              data-slot="progress-segment"
              data-filled={index < filled ? "" : undefined}
              className="bg-muted data-filled:bg-tone h-full flex-1 rounded-full"
            />
          ));
        }}
      </ProgressTrack>
      {inline && <ProgressValue className="ml-0 shrink-0 text-xs" />}
    </ProgressRoot>
  );
}

function ProgressTrack({
  className,
  ...props
}: ComponentProps<typeof ProgressTrackPrimitive>) {
  return (
    <ProgressTrackPrimitive
      className={cnState(
        "relative flex h-1 w-full min-w-0 items-center overflow-x-hidden rounded-full bg-muted",
        className
      )}
      data-slot="progress-track"
      {...props}
    />
  );
}

function ProgressIndicator({
  className,
  ...props
}: ComponentProps<typeof ProgressIndicatorPrimitive>) {
  return (
    <ProgressIndicatorPrimitive
      data-slot="progress-indicator"
      className={cnState(
        "h-full bg-tone transition-all data-indeterminate:w-1/3 motion-safe:data-indeterminate:animate-pulse motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  );
}

function ProgressLabel({
  className,
  ...props
}: ComponentProps<typeof ProgressLabelPrimitive>) {
  return (
    <ProgressLabelPrimitive
      className={cnState("text-sm font-medium", className)}
      data-slot="progress-label"
      {...props}
    />
  );
}

function ProgressValue({
  className,
  ...props
}: ComponentProps<typeof ProgressValuePrimitive>) {
  return (
    <ProgressValuePrimitive
      className={cnState(
        "ml-auto text-sm text-muted-foreground tabular-nums",
        className
      )}
      data-slot="progress-value"
      {...props}
    />
  );
}

export {
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,
};
export type { ProgressProps };
