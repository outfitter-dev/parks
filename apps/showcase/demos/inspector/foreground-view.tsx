"use client";

import { Button } from "@outfitter/parks/components/button";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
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
import { paletteNames, isPaletteName } from "@outfitter/parks/lib/palette";
import type { PaletteName } from "@outfitter/parks/lib/palette";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";
import { useEffect, useState } from "react";

import { normalText } from "./contrast";
import { foregroundSamples } from "./foreground";
import { formatRatio } from "./measure";
import { modes } from "./model";
import type { Mode } from "./model";
import { ScopePanel } from "./preview";

const all = "All palettes";
const options = [all, ...paletteNames].map((value) => ({
  value,
  label: value,
}));

function PaletteRow({
  graph,
  palette,
  mode,
  white,
  pinned,
}: {
  graph: TokenGraph;
  palette: PaletteName;
  mode: Mode;
  white: boolean;
  pinned: boolean;
}) {
  const [samples, setSamples] =
    useState<ReturnType<typeof foregroundSamples>>();
  useEffect(() => {
    setSamples(foregroundSamples(graph, palette, mode, white));
  }, [graph, palette, mode, white]);
  return (
    <ScopePanel scope="base" mode={mode} className="gap-2 px-1 sm:px-4">
      <div className="flex items-center justify-between px-2 text-xs font-medium">
        <span className="capitalize">{mode} mode</span>
        <span className="text-muted-foreground">Rest / hover</span>
      </div>
      {samples?.length === 3 ? (
        <div className="grid grid-cols-3 gap-1 text-center text-xs tabular-nums">
          {samples.map(
            ({ name, label, fill, hover, blend, restRatio, hoverRatio }) => (
              <div
                key={name}
                data-label-choice={name}
                className="grid min-w-0 justify-items-center gap-1"
              >
                <span className="font-medium">{name}</span>
                <Button
                  type="button"
                  size="sm"
                  tone="brand"
                  variant={blend ? "solid" : "tint"}
                  aria-label={`Continue, ${palette}, ${mode} mode, ${name} label`}
                  style={
                    blend
                      ? {
                          color: "var(--button-solid-ink)",
                          ...{
                            "--button-solid": pinned ? hover.css : fill.css,
                            "--button-solid-hover": hover.css,
                            "--button-solid-ink": label.css,
                          },
                        }
                      : {
                          color: label.css,
                          ...{
                            "--tone-fill": pinned ? hover.css : fill.css,
                            "--tone-fill-hover": hover.css,
                          },
                        }
                  }
                >
                  Continue
                </Button>
                <span className="font-mono">
                  {pinned ? hover.hex : fill.hex}
                </span>
                <span className="text-muted-foreground">
                  {blend ? "Source ink" : "Ink"} {label.hex}
                  {label.alpha < 1
                    ? ` / ${Math.round(label.alpha * 100)}%`
                    : ""}
                </span>
                <span>
                  {formatRatio(restRatio)} / {formatRatio(hoverRatio)}
                </span>
                {Math.min(restRatio, hoverRatio) < normalText ? (
                  <span className="font-medium">Below {normalText}:1</span>
                ) : null}
              </div>
            )
          )}
        </div>
      ) : (
        <p className="text-sm">
          {samples ? "Could not measure this palette." : "Measuring…"}
        </p>
      )}
    </ScopePanel>
  );
}

export function ForegroundView({ graph }: { graph: TokenGraph }) {
  const [palette, setPalette] = useState<PaletteName | typeof all>("orange");
  const [pinned, setPinned] = useState(false);
  const [white, setWhite] = useState(false);
  return (
    <div className="@container grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44 max-w-full">
          <Field>
            <FieldLabel>Preview palette</FieldLabel>
            <Select
              items={options}
              value={palette}
              onValueChange={(next) => {
                if (
                  typeof next === "string" &&
                  (next === all || isPaletteName(next))
                ) {
                  setPalette(next);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <ToggleGroup
          aria-label="Light label colour"
          size="sm"
          deselectable={false}
          value={[white ? "white" : "near"]}
          onValueChange={([value]) => setWhite(value === "white")}
        >
          <ToggleGroupItem value="near">Near-white</ToggleGroupItem>
          <ToggleGroupItem value="white">White</ToggleGroupItem>
        </ToggleGroup>
        <Button
          type="button"
          size="sm"
          variant={pinned ? "solid" : "outline"}
          aria-pressed={pinned}
          onClick={() => setPinned(!pinned)}
        >
          Pin hover
        </Button>
      </div>
      {(palette === all ? paletteNames : [palette]).map((name) => (
        <div
          key={name}
          data-label-palette={name}
          className="grid grid-cols-1 gap-2 @3xl:grid-cols-2"
        >
          <h3 className="col-span-full flex items-center gap-2 text-sm font-medium capitalize">
            <span
              aria-hidden="true"
              className="size-3 rounded-full"
              data-inspector-scope="base-light"
              style={{ backgroundColor: `var(--color-${name}-500)` }}
            />
            {name}
          </h3>
          {modes.map((mode) => (
            <PaletteRow
              key={mode}
              mode={mode}
              palette={name}
              graph={graph}
              pinned={pinned}
              white={white}
            />
          ))}
        </div>
      ))}
      <p className="text-muted-foreground text-xs">
        Choose All palettes to see every hue. Pin hover to compare hover fills
        and their hex values. Auto is the shipped 95% Screen treatment; Light
        and Dark keep the earlier normal-blend comparison. This preview leaves
        your seeds and export unchanged.
      </p>
    </div>
  );
}
