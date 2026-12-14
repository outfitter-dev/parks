"use client";

import { Button } from "@outfitter/parks/components/button";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@outfitter/parks/components/select";
import { Switch } from "@outfitter/parks/components/switch";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import { isPaletteName, paletteNames } from "@outfitter/parks/lib/palette";
import type { PaletteName } from "@outfitter/parks/lib/palette";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";
import { useEffect, useState } from "react";

import { blends, compare, ramps } from "./blend-lab";
import type { Blend, Strategy } from "./blend-lab";
import { BlendReport } from "./blend-report";
import { normalText } from "./contrast";
import type { Readings } from "./use-measurements";

const options = paletteNames.map((value) => ({ value, label: value }));

function Choice<T extends string>({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: readonly T[];
  value: T;
  change: (value: T) => void;
}) {
  return (
    <div className="grid justify-items-start gap-1 text-xs font-medium">
      {label}
      <ToggleGroup
        aria-label={label}
        size="sm"
        deselectable={false}
        value={[value]}
        onValueChange={([picked]) => {
          const match = items.find((item) => item === picked);
          if (match) {
            change(match);
          }
        }}
      >
        {items.map((item) => (
          <ToggleGroupItem key={item} value={item}>
            {item}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function BlendLab({
  graph,
  readings,
}: {
  graph: TokenGraph;
  readings: Readings;
}) {
  const [palette, setPalette] = useState<PaletteName>("orange");
  const [strategy, setStrategy] = useState<Strategy>("Light");
  const [ink, setInk] = useState<"Pure" | "Theme" | "Custom">("Theme");
  const [custom, setCustom] = useState("#fff1dc");
  const [opacity, setOpacity] = useState(95);
  const [target, setTarget] = useState(normalText);
  const [adjust, setAdjust] = useState(true);
  const [rendering, setRendering] = useState<"Live" | "Resolved">("Live");
  const [selected, setSelected] = useState<Blend[]>([
    "normal",
    "screen",
    "multiply",
  ]);
  const [ranges, setRanges] = useState<ReturnType<typeof ramps>>([]);
  const [results, setResults] = useState<ReturnType<typeof compare>>([]);
  const light = readings["base-dark"]?.["--foreground"]?.hex;
  const dark = readings["base-light"]?.["--foreground"]?.hex;
  useEffect(() => {
    if (!light || !dark) {
      return;
    }
    const inks = {
      Pure: { Light: "#ffffff", Dark: "#000000" },
      Theme: { Light: light, Dark: dark },
      Custom: { Light: custom, Dark: custom },
    };
    setRanges(ramps(graph, palette, inks[ink]));
  }, [graph, palette, ink, custom, light, dark]);
  useEffect(() => {
    setResults(compare(ranges, strategy, selected, opacity, target, adjust));
  }, [ranges, strategy, selected, opacity, target, adjust]);

  return (
    <div className="@container grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-36">
          <Field>
            <FieldLabel>Lab palette</FieldLabel>
            <Select
              items={options}
              value={palette}
              onValueChange={(next) => {
                if (typeof next === "string" && isPaletteName(next)) {
                  setPalette(next);
                }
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
          </Field>
        </div>
        <Choice
          label="Strategy"
          items={["Auto", "Light", "Dark"] as const}
          value={strategy}
          change={setStrategy}
        />
        <Choice
          label="Ink"
          items={["Pure", "Theme", "Custom"] as const}
          value={ink}
          change={setInk}
        />
        {ink === "Custom" ? (
          <div className="w-28">
            <Field>
              <FieldLabel>Custom ink</FieldLabel>
              <Input
                type="color"
                value={custom}
                onChange={(e) => setCustom(e.currentTarget.value)}
              />
            </Field>
          </div>
        ) : null}
        <Choice
          label="Rendering"
          items={["Live", "Resolved"] as const}
          value={rendering}
          change={setRendering}
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1">
          <Field>
            <FieldLabel>Opacity · {opacity}%</FieldLabel>
            <Input
              className="cursor-pointer px-0 accent-current"
              type="range"
              list="blend-opacity-stops"
              min={0}
              max={100}
              step={1}
              value={String(opacity)}
              onChange={(e) => setOpacity(e.currentTarget.valueAsNumber)}
              aria-label="Ink opacity"
              aria-valuetext={`${opacity}%`}
            />
            <datalist id="blend-opacity-stops">
              {[80, 85, 90, 95, 100].map((stop) => (
                <option key={stop} value={stop} />
              ))}
            </datalist>
          </Field>
        </div>
        <Choice
          label="Target"
          items={["4.5:1", "7:1"] as const}
          value={target === 7 ? "7:1" : "4.5:1"}
          change={(value) => setTarget(value === "7:1" ? 7 : normalText)}
        />
        <div className="pb-1">
          <Field orientation="horizontal">
            <Switch checked={adjust} onCheckedChange={setAdjust} />
            <FieldLabel>Adjust fill</FieldLabel>
          </Field>
        </div>
      </div>
      <div
        role="group"
        aria-label="Blend modes"
        className="flex flex-wrap gap-2"
      >
        {blends.map((blend) => {
          const active = selected.includes(blend);
          return (
            <Button
              key={blend}
              type="button"
              size="sm"
              className="capitalize"
              aria-pressed={active}
              variant={active ? "solid" : "outline"}
              disabled={active && selected.length === 1}
              onClick={() =>
                setSelected(
                  active
                    ? selected.filter((item) => item !== blend)
                    : blends.filter(
                        (item) => item === blend || selected.includes(item)
                      )
                )
              }
            >
              {blend.replace("-", " ")}
            </Button>
          );
        })}
      </div>
      <p className="text-muted-foreground text-xs">
        Light moves the fill toward black. Dark moves it toward white. Auto
        tries both and favours the smaller passing shift.{" "}
        {ink === "Custom"
          ? "Custom keeps your ink in either direction."
          : "Theme uses the preset’s light and dark text colours. Pure uses white and black."}
      </p>
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {results.map((result) => (
          <BlendReport
            key={result.blend}
            result={result}
            opacity={opacity}
            live={rendering === "Live"}
            adjust={adjust}
          />
        ))}
        {results.length ? null : (
          <p className="text-sm">No measurements available.</p>
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        Live blends the label in CSS. Resolved paints the opaque sRGB result
        sampled on canvas. Both views report canvas ratios for solid pixels
        before rounding. Check near-threshold results in context because CSS
        rounding can differ. The search checks rest and hover in 1% OKLab steps.
        ΔE OK measures the distance from the original fill. Zero means no
        change. These previews never change your export.
      </p>
    </div>
  );
}
