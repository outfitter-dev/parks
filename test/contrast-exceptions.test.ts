import { describe, expect, it } from "vitest";

import { contrastReport } from "../packages/parks/src/internal/contrast-report";
import type { ContrastResult } from "../packages/parks/src/rules/contrast";

const sample: ContrastResult = {
  mode: "dark",
  tone: "brand",
  base: "card",
  text: "tone-contrast",
  surface: "tone-solid-hover",
  textRgb: [255, 255, 255],
  surfaceRgb: [128, 128, 128],
  minimum: 4.5,
  ratio: 3.95,
  ok: false,
};
const exception = {
  pair: "dark brand tone-contrast on tone-solid-hover over card",
  minimum: 3.9,
  reason: "Only used for large headings in this theme",
};

describe("contrast exceptions", () => {
  it("reports a reviewed pair without relaxing the other samples", () => {
    const report = contrastReport(
      [
        sample,
        { ...sample, mode: "light" },
        { ...sample, base: "background" },
        { ...sample, tone: "info" },
        { ...sample, surface: "tone" },
      ],
      [exception]
    );
    expect(report.exceptions).toHaveLength(1);
    expect(report.exceptions[0]).toContain(exception.reason);
    expect(report.failures).toHaveLength(4);
  });
  it("blocks regressions below the approved floor and invalid colours", () => {
    for (const result of [
      { ...sample, ratio: 3.8999 },
      { ...sample, invalid: "unresolved" },
    ]) {
      expect(contrastReport([result], [exception]).failures).toHaveLength(1);
    }
  });
  it("rejects malformed, duplicate, unknown and obsolete exceptions", () => {
    for (const input of [
      null,
      {},
      [null],
      [exception, exception],
      [{ ...exception, pair: "*" }],
      [{ ...exception, reason: " " }],
      [{ ...exception, minimum: 1 }],
      [{ ...exception, minimum: 4.5 }],
      [{ ...exception, mode: "light" }],
    ]) {
      expect(() => contrastReport([sample], input)).toThrow();
    }
    expect(() =>
      contrastReport([{ ...sample, ratio: 5, ok: true }], [exception])
    ).toThrow();
  });
});
