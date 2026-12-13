"use client";

import { Prose } from "@outfitter/parks/components/prose";
import { contrastRatio } from "@outfitter/parks/rules/contrast";
import type { Rgb } from "@outfitter/parks/rules/contrast";
import { useEffect, useRef, useState } from "react";

import { normalText } from "./contrast";
import { formatRatio } from "./measure";
import type { Measured } from "./measure";
import { modes } from "./model";
import type { Mode } from "./model";
import type { Readings } from "./use-measurements";

const width = 480;
const height = 72;
const sample = "Continue to Yosemite";

/** The gradient's stops, all theme roles: resting fill, hover fill, page. */
export const blendStops = [
  { name: "--color-tone", label: "brand fill" },
  { name: "--color-tone-solid-hover", label: "hover fill" },
  { name: "--background", label: "page" },
] as const;

export type BlendResult = {
  /** Lowest label/backdrop ratio under fully painted glyph pixels. */
  glyphMin: number;
  /** Where that pixel is, as a share of the width (0..1). */
  glyphAt: number;
  /** Lowest ratio anywhere along the band, text or not. */
  bandMin: number;
  bandAt: number;
  solid: number;
  blended: number;
};

const near = (one: Rgb, two: Rgb) =>
  one.every((part, index) => Math.abs(part - (two[index] ?? 0)) <= 2);

/**
 * Draw the gradient, read it back, draw the label over it and read again.
 * Pixels the label left unchanged are backdrop; pixels equal to the label
 * colour are glyph cores; the rest are anti-aliased edges, counted apart.
 */
function composite(
  element: HTMLCanvasElement,
  stops: readonly Measured[],
  label: Measured
): BlendResult {
  const scale = window.devicePixelRatio || 1;
  element.width = Math.round(width * scale);
  element.height = Math.round(height * scale);
  const context = element.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("No 2D canvas context");
  }
  const { width: w, height: h } = element;
  const gradient = context.createLinearGradient(0, 0, w, 0);
  for (const [index, stop] of stops.entries()) {
    gradient.addColorStop(index / Math.max(stops.length - 1, 1), stop.css);
  }
  context.fillStyle = gradient;
  context.fillRect(0, 0, w, h);
  const backdrop = context.getImageData(0, 0, w, h).data;
  const font = getComputedStyle(element).fontFamily;
  context.font = `600 ${Math.round(30 * scale)}px ${font}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = label.css;
  context.fillText(sample, w / 2, h / 2);
  const painted = context.getImageData(0, 0, w, h).data;
  const result: BlendResult = {
    glyphMin: Infinity,
    glyphAt: 0,
    bandMin: Infinity,
    bandAt: 0,
    solid: 0,
    blended: 0,
  };
  const row = Math.floor(h / 2) * w * 4;
  for (let x = 0; x < w; x += 1) {
    const at = row + x * 4;
    const back: Rgb = [
      backdrop[at] ?? 0,
      backdrop[at + 1] ?? 0,
      backdrop[at + 2] ?? 0,
    ];
    const ratio = contrastRatio(label.rgb, back);
    if (ratio < result.bandMin) {
      result.bandMin = ratio;
      result.bandAt = x / w;
    }
  }
  for (let at = 0; at < painted.length; at += 4) {
    const front: Rgb = [
      painted[at] ?? 0,
      painted[at + 1] ?? 0,
      painted[at + 2] ?? 0,
    ];
    const back: Rgb = [
      backdrop[at] ?? 0,
      backdrop[at + 1] ?? 0,
      backdrop[at + 2] ?? 0,
    ];
    if (near(front, back)) {
      continue;
    }
    if (!near(front, label.rgb)) {
      result.blended += 1;
      continue;
    }
    result.solid += 1;
    const ratio = contrastRatio(label.rgb, back);
    if (ratio < result.glyphMin) {
      result.glyphMin = ratio;
      result.glyphAt = ((at / 4) % w) / w;
    }
  }
  return result;
}

function nearestStop(at: number): string {
  const index = Math.round(at * (blendStops.length - 1));
  return blendStops[index]?.label ?? "";
}

function BlendCanvas({ mode, readings }: { mode: Mode; readings: Readings }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [result, setResult] = useState<BlendResult | null>(null);
  const row = readings[`edit-${mode}`];
  const stops = blendStops.map((stop) => row?.[stop.name]);
  const label = row?.["--color-tone-contrast"];
  const key = [...stops.map((stop) => stop?.css), label?.css].join("|");

  useEffect(() => {
    const ready = stops.filter((stop): stop is Measured => Boolean(stop));
    if (ref.current && label && ready.length === stops.length) {
      setResult(composite(ref.current, ready, label));
    }
    // The key is every colour the drawing reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const summary = result
    ? `Lowest under the glyphs ${formatRatio(result.glyphMin)} at ${Math.round(result.glyphAt * 100)}% across, near the ${nearestStop(result.glyphAt)}.`
    : "Measuring.";
  return (
    <figure className="grid min-w-0 content-start gap-2" data-blend={mode}>
      <canvas
        ref={ref}
        role="img"
        aria-label={`Label over the gradient, ${mode}. ${summary}`}
        className="ring-border-muted h-auto w-full rounded-md ring-1"
        style={{ aspectRatio: `${width} / ${height}` }}
      />
      <figcaption className="grid gap-1 text-sm">
        <span className="font-medium capitalize">{mode}</span>
        {result ? (
          <>
            <span
              data-blend-min={result.glyphMin.toFixed(2)}
              className={
                result.glyphMin < normalText ? "text-destructive" : undefined
              }
            >
              {summary}
              {result.glyphMin < normalText ? ` Below ${normalText}:1.` : ""}
            </span>
            <span className="text-muted-foreground">
              {`Lowest along the whole band ${formatRatio(result.bandMin)} at ${Math.round(result.bandAt * 100)}%. ${result.solid} solid glyph pixels measured; ${result.blended} anti-aliased edge pixels left out.`}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">{summary}</span>
        )}
      </figcaption>
    </figure>
  );
}

export function Blends({ readings }: { readings: Readings }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <p className="text-sm">
        The label colour (--color-tone-contrast) is drawn over a gradient from{" "}
        {blendStops.map((stop) => stop.name).join(" to ")}, all measured in the
        edited scope. The canvas is read once without the label and once with
        it, and every pixel the label fully covers is compared with the backdrop
        beneath it.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {modes.map((mode) => (
          <BlendCanvas key={mode} mode={mode} readings={readings} />
        ))}
      </div>
      <Prose size="sm" className="text-muted-foreground">
        <p>
          This is flat colour on a synthetic gradient. A real scene still needs
          its own capture: images, video, backdrop filters, ancestor opacity and
          the anti-aliased edges of glyphs all change what a reader sees. See{" "}
          <a href="https://github.com/outfitter-dev/parks/blob/main/packages/parks/README.md#blends-and-variable-backgrounds">
            Blends and variable backgrounds
          </a>{" "}
          for the capture procedure.
        </p>
      </Prose>
    </div>
  );
}
