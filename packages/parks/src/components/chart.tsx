"use client";

import { useId } from "react";
import type { ComponentProps } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#components/table";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

type ChartPoint = { label: string; value: number };
type ChartProps = Omit<ComponentProps<"figure">, "children"> & {
  /** A single series in display order, with equally spaced categories. */
  data: readonly ChartPoint[];
  label: string;
  valueLabel?: string;
  tone?: Tone;
  formatValue?: (value: number) => string;
};

/** A small trend chart with exact values available in a native disclosure. */
function Chart({
  data,
  label,
  valueLabel = "Value",
  tone = "brand",
  formatValue = String,
  className,
  ...props
}: ChartProps) {
  const id = useId();
  if (data.some((point) => !Number.isFinite(point.value))) {
    throw new RangeError("Chart values must be finite numbers");
  }
  let minimum = data[0]?.value ?? 0;
  let maximum = minimum;
  for (const point of data) {
    minimum = Math.min(minimum, point.value);
    maximum = Math.max(maximum, point.value);
  }
  // Normalize before subtraction so opposite large finite values stay finite.
  const plotMinimum = Math.min(0, minimum);
  const plotMaximum = Math.max(0, maximum);
  const scale = Math.max(Math.abs(plotMinimum), Math.abs(plotMaximum)) || 1;
  const low = plotMinimum / scale;
  const span = plotMaximum / scale - low || 1;
  const y = (value: number) => 164 - ((value / scale - low) / span) * 148;
  const points = data.map((point, index) => ({
    ...point,
    x: data.length === 1 ? 300 : 8 + (index / (data.length - 1)) * 584,
    y: y(point.value),
  }));
  return (
    <figure
      data-slot="chart"
      data-tone={tone}
      aria-labelledby={id}
      className={cnState("px-text grid min-w-0 gap-3 wrap-anywhere", className)}
      {...props}
    >
      <figcaption id={id} className="text-sm font-medium">
        {label}
      </figcaption>
      {data.length === 0 ? (
        <p className="text-muted-foreground text-sm">No data available.</p>
      ) : (
        <>
          <p className="text-muted-foreground text-xs tabular-nums">
            {valueLabel}{" "}
            {minimum === maximum
              ? formatValue(minimum)
              : `range ${formatValue(minimum)}–${formatValue(maximum)}`}
          </p>
          <svg
            viewBox="0 0 600 180"
            aria-hidden="true"
            className="text-tone-strong aspect-[10/3] w-full overflow-visible"
          >
            <line
              x1="8"
              x2="592"
              y1={y(0)}
              y2={y(0)}
              className="stroke-border"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={points.map((point) => `${point.x},${point.y}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
            {points.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r="3"
                fill="currentColor"
              />
            ))}
          </svg>
          <div className="text-muted-foreground grid min-w-0 grid-cols-2 gap-3 text-xs">
            <span className="min-w-0">{data[0]?.label}</span>
            {data.length > 1 && (
              <span className="min-w-0 text-end">{data.at(-1)?.label}</span>
            )}
          </div>
          <details className="min-w-0 text-sm">
            <summary className="text-muted-foreground cursor-pointer">
              View data
            </summary>
            <Table aria-label={`${label} data`}>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Period</TableHead>
                  <TableHead scope="col">{valueLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((point, index) => (
                  <TableRow key={index}>
                    <TableCell>{point.label}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatValue(point.value)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </details>
        </>
      )}
    </figure>
  );
}

export { Chart };
export type { ChartPoint, ChartProps };
