import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Chart } from "../packages/parks/src/components/chart";

function render(values: number[]) {
  return renderToStaticMarkup(
    createElement(Chart, {
      label: "Visits",
      valueLabel: "Guests",
      data: values.map((value, index) => ({
        label: `Day ${index + 1}`,
        value,
      })),
    })
  );
}

describe("Chart", () => {
  it("explains an empty series without drawing a misleading trend", () => {
    const html = render([]);
    expect(html).toContain("No data available.");
    expect(html).not.toContain("<svg");
  });

  it.each([[0], [12], [4, 4, 4], [-4, 0, 6], [-1e308, 1e308]])(
    "draws finite coordinates for %j",
    (...values) => {
      const html = render(values);
      expect(html).not.toMatch(/NaN|Infinity/u);
      expect(html.match(/<circle /gu)).toHaveLength(values.length);
      expect(html).toContain("<summary");
      expect(html).toContain("Visits data");
      expect(html).toContain("Guests");
      for (const value of values) {
        expect(html).toContain(`>${value}<`);
      }
    }
  );

  it("rejects invalid values instead of omitting them from the chart", () => {
    for (const value of [Number.NaN, Infinity, -Infinity]) {
      expect(() => render([value])).toThrow("finite numbers");
    }
  });
});
