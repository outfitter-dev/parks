import { buttonVariants } from "@outfitter/parks/components/button";

import type { Comparison } from "./blend-lab";
import { formatRatio } from "./measure";
import { modes } from "./model";
import { ScopePanel } from "./preview";

function Chip({ hex }: { hex: string }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono">
      <span
        aria-hidden="true"
        className="ring-border-strong size-3 rounded-full ring-1 ring-inset"
        style={{ backgroundColor: hex }}
      />
      {hex}
    </span>
  );
}

export function BlendReport({
  result,
  opacity,
  live,
  adjust,
}: {
  result: Comparison;
  opacity: number;
  live: boolean;
  adjust: boolean;
}) {
  const { blend, source, rest, hover, amount, distance, passes, peak } = result;
  const states = [
    ["Rest", rest],
    ["Hover", hover],
  ] as const;
  const failure = adjust ? "No match" : "Below target";
  return (
    <section
      data-blend-result={blend}
      data-pass={passes}
      className="border-border grid min-w-0 content-start gap-3 rounded-xl border p-3 text-xs tabular-nums"
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h3 className="text-sm font-medium capitalize">{blend}</h3>
        <span
          className={passes ? "font-medium" : "text-destructive font-medium"}
        >
          {passes ? "Meets target" : failure}
        </span>
      </div>
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="sr-only">Original fill</span>
          <Chip hex={result.original} />
          <span aria-hidden="true">→</span>
          <Chip hex={rest.fill} />
        </div>
        <div className="text-muted-foreground flex flex-wrap justify-between gap-1">
          <span>
            {amount
              ? `${amount}% toward ${result.side === "Light" ? "black" : "white"}`
              : "Original fill"}
          </span>
          <span>ΔE OK {distance.toFixed(3)}</span>
        </div>
      </div>
      <div className="grid gap-1" aria-hidden="true">
        <div className="text-muted-foreground grid grid-cols-2 text-center">
          <span>Rest</span>
          <span>Hover</span>
        </div>
        {modes.map((mode) => (
          <ScopePanel
            key={mode}
            scope="base"
            mode={mode}
            className="grid-cols-2 justify-items-center gap-1 p-2"
          >
            {states.map(([name, sample]) => (
              <span
                key={name}
                data-lab-sample={name}
                className={buttonVariants({
                  variant: "tint",
                  size: "sm",
                  className: "isolate",
                })}
                style={{ backgroundColor: sample.fill }}
              >
                <span
                  className="text-trim"
                  style={
                    live
                      ? {
                          color: source,
                          opacity: opacity / 100,
                          mixBlendMode: blend,
                        }
                      : { color: sample.ink }
                  }
                >
                  Continue
                </span>
              </span>
            ))}
          </ScopePanel>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-1">
        Source ink
        <Chip hex={source} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {states.map(([name, sample]) => (
          <div key={name} className="grid justify-items-start gap-1">
            <span className="text-muted-foreground">{name}</span>
            <strong className="text-sm font-medium">
              {formatRatio(sample.ratio)}
            </strong>
            <span className="text-muted-foreground">Fill</span>
            <Chip hex={sample.fill} />
            <span className="text-muted-foreground">Effective ink</span>
            <Chip hex={sample.ink} />
          </div>
        ))}
      </div>
      {!passes && adjust ? (
        <p>
          Best across both states: {formatRatio(peak)}. Original fill shown.
        </p>
      ) : null}
    </section>
  );
}
