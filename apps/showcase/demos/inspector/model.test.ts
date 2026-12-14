import { describe, expect, it } from "vitest";

import { loadInspectorData } from "./data";
import {
  buildGraph,
  defaultPreset,
  editsSource,
  exportCss,
  scopeCss,
  seedValues,
  smallestOverrides,
} from "./model";

const data = loadInspectorData();

function effective(seeds: ReadonlyMap<string, string>): Map<string, string> {
  return new Map([...seeds].filter(([, value]) => value !== "initial"));
}

describe("theme inspector export", () => {
  it("round-trips a non-default preset pasted after the defaults", () => {
    const edited = seedValues(
      buildGraph(data, "linear", [editsSource({ "--neutral-tint": "0.4" })])
    );
    const overrides = smallestOverrides(
      seedValues(buildGraph(data, defaultPreset)),
      edited
    );
    const trip = buildGraph(data, defaultPreset, [
      { name: "exported.css", text: exportCss(overrides), theme: true },
    ]);
    expect(effective(seedValues(trip))).toEqual(effective(edited));
  });

  it("clears a seed the baseline sets and the edit drops", () => {
    const baseline = new Map([["--primary-seed", "var(--brand)"]]);
    const edited = new Map([["--primary-seed", "initial"]]);
    expect(smallestOverrides(baseline, edited)).toEqual([
      ["--primary-seed", "initial"],
    ]);
    expect(smallestOverrides(edited, new Map())).toEqual([]);
  });
});

describe("theme inspector scopes", () => {
  it("clears optional primary seeds a preset leaves unset", () => {
    const graph = buildGraph(data, "outfitter");
    const css = scopeCss("base-light", graph, seedValues(graph), "light");
    expect(css).toContain("--primary-seed: initial;");
    expect(css).toContain("--primary-hover-seed: initial;");
    expect(css).toContain("--primary-button-hover-seed: initial;");
  });
});
