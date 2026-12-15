import path from "node:path";

import { describe, expect, it } from "vitest";

import { loadParks } from "../packages/parks/src/rules/discover";
import {
  compareSources,
  explain,
  utilityBodies,
} from "../scripts/visual-trace";

const root = path.join(import.meta.dirname, "..");
const parks = loadParks();
const ring = (width: number) =>
  `rgba(0, 0, 0, 0) 0px 0px 0px 0px, oklch(0.67 0.18 46 / 0.35) 0px 0px 0px ${width}px`;

describe("visual change trace", () => {
  it("finds no source changes between a checkout and itself", () => {
    expect(compareSources(root, root).changes).toEqual({
      tokens: [],
      utilities: [],
      components: [],
    });
  });

  it("marks values the browser used as measured, showing only what moved", () => {
    const { components, causes } = explain(
      parks,
      { tokens: [], utilities: ["focus-ring"], components: [] },
      ["button", "tabs-tab"],
      { "tabs-tab": { "box-shadow": ring(3) } },
      { "tabs-tab": { "box-shadow": ring(2) } }
    );

    expect(components).toEqual(["button", "tabs"]);
    expect(causes).toContainEqual({
      kind: "measured",
      text: "tabs-tab box-shadow: …oklch(0.67 0.18 46 / 0.35) 0px 0px 0px 3px → …oklch(0.67 0.18 46 / 0.35) 0px 0px 0px 2px",
    });
    expect(causes).toContainEqual({
      kind: "inferred",
      text: "button applies changed focus-ring",
    });
    expect(causes).toContainEqual({
      kind: "inferred",
      text: "tabs applies changed focus-ring",
    });
  });

  it("explains a utility inherited via another component's styles", () => {
    const { causes } = explain(
      parks,
      { tokens: [], utilities: ["focus-ring"], components: [] },
      ["pagination-link"],
      {},
      {}
    );
    expect(causes).toEqual([
      {
        kind: "inferred",
        text: "pagination inherits changed focus-ring through button",
      },
    ]);
  });

  it("reports instances that came and went when a slot renders several times", () => {
    const { causes } = explain(
      parks,
      { tokens: [], utilities: [], components: [] },
      ["badge"],
      { badge: { color: "red | blue" } },
      { badge: { color: "blue | green" } }
    );

    expect(causes).toEqual([
      { kind: "measured", text: "badge color: red → green" },
    ]);
  });
});

describe("utility bodies", () => {
  const sheet = (divisor: number, spacing = " ") =>
    `/* lift */\n@utility label-lift {\n  translate:${spacing}0 calc(var(--x) / ${divisor});\n  &:hover { color: red; }\n}`;

  it("changes when a declaration value changes", () => {
    const before = utilityBodies([{ name: "a", text: sheet(4) }]);
    const after = utilityBodies([{ name: "a", text: sheet(2) }]);

    expect(before.get("label-lift")).not.toBe(after.get("label-lift"));
  });

  it("ignores comments and formatting", () => {
    const before = utilityBodies([{ name: "a", text: sheet(4) }]);
    const after = utilityBodies([
      { name: "a", text: `\n\n${sheet(4, "   ").replace("/* lift */", "")}` },
    ]);

    expect(before.get("label-lift")).toBe(after.get("label-lift"));
  });
});
