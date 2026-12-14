import { Button, buttonVariants } from "@outfitter/parks/components/button";
import { paletteNames } from "@outfitter/parks/lib/palette";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";
import { useEffect, useState } from "react";

import { screenFills, screenOpacity } from "./blend-lab";
import { normalText } from "./contrast";
import { formatRatio } from "./measure";
import type { Readings } from "./use-measurements";

type Fill = ReturnType<typeof screenFills>[number];

function Sample({ result, hover }: { result: Fill; hover: boolean }) {
  const state = hover ? result.hover : result.rest;
  return (
    <div
      className="grid min-w-0 gap-1 text-center"
      data-fill-path={result.lightnessOnly ? "lightness" : "mix"}
    >
      <span className="font-medium">
        {result.lightnessOnly ? "OKLCH L" : "Black mix"}
      </span>
      <span
        className={buttonVariants({
          variant: "tint",
          size: "sm",
          className: "isolate w-full",
        })}
        style={{ backgroundColor: state.fill }}
      >
        <span
          style={{
            mixBlendMode: "screen",
            opacity: screenOpacity / 100,
            color: result.source,
          }}
        >
          Continue
        </span>
      </span>
      <span className="font-mono">{state.fill}</span>
      {result.passes ? (
        <>
          <span className="font-medium">
            {result.amount}% {result.lightnessOnly ? "less L" : "black"}
          </span>
          <span>C {result.chroma.toFixed(3)}</span>
          <span>ΔE {result.distance.toFixed(3)}</span>
          <span className="text-muted-foreground">
            {formatRatio(result.rest.ratio)} / {formatRatio(result.hover.ratio)}
          </span>
        </>
      ) : (
        <span>No match</span>
      )}
    </div>
  );
}

export function ScreenFills({
  graph,
  readings,
}: {
  graph: TokenGraph;
  readings: Readings;
}) {
  const source = readings["base-dark"]?.["--foreground"]?.hex;
  const [hover, setHover] = useState(false);
  const [rows, setRows] = useState<{ palette: string; results: Fill[] }[]>([]);
  useEffect(() => {
    if (!source) {
      return;
    }
    setRows(
      paletteNames.map((palette) => ({
        palette,
        results: screenFills(graph, palette, source, normalText),
      }))
    );
  }, [source, graph]);
  return (
    <div className="grid gap-3 text-xs tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground max-w-prose">
          Mixing with black reduces lightness and chroma together. OKLCH changes
          lightness alone, but sRGB conversion can shift chroma and hue. C is
          the resulting chroma and ΔE is the OKLab distance from the original,
          both at rest. Ratios show rest / hover.
        </p>
        <Button
          type="button"
          size="sm"
          variant={hover ? "solid" : "outline"}
          aria-pressed={hover}
          onClick={() => setHover(!hover)}
        >
          Show hover fills
        </Button>
      </div>
      <div className="grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ palette, results }) => {
          const [first] = results;
          return (
            <section
              key={palette}
              data-screen-palette={palette}
              className="grid min-w-0 gap-2 pb-3"
            >
              <h3 className="flex flex-wrap items-center gap-2 border-t pt-3">
                {first && (
                  <span
                    className="border-border size-4 rounded-full border"
                    style={{ backgroundColor: first.original }}
                  />
                )}
                <span className="font-medium capitalize">{palette}</span>
                {first && (
                  <span className="text-muted-foreground">
                    {first.original} · C {first.originalChroma.toFixed(3)}
                  </span>
                )}
              </h3>
              {results.length === 2 ? (
                <div className="grid grid-cols-2 gap-2">
                  {results.map((result) => (
                    <Sample
                      key={String(result.lightnessOnly)}
                      result={result}
                      hover={hover}
                    />
                  ))}
                </div>
              ) : (
                <p>Measurement unavailable</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
