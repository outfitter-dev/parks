/* eslint-disable no-await-in-loop -- Each measurement mutates one shared page and must finish before the next theme. */
import { strict as assert } from "node:assert";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Locator, Page } from "playwright-core";

import { paletteNames } from "../packages/parks/src/lib/palette";
import {
  compileTheme,
  defaultTheme,
  presets,
} from "../packages/parks/src/lib/theme";
import { contrastRatio } from "../packages/parks/src/rules/contrast";
import type { Rgb } from "../packages/parks/src/rules/contrast";
import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

type Sample = { background: Rgb; foreground: Rgb };
type ThemeCase = {
  css: string;
  expectedHover?: Rgb;
  hoverMustNotReduce?: boolean;
  label: string;
};

// Both sampled Button variants use normal-sized text and are part of the
// published contrast inventory, so no component-specific exception applies.
const normalLabelMinimum = 4.5;

function sample(button: Locator): Promise<Sample> {
  return button.evaluate((element) => {
    const style = getComputedStyle(element);
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("Canvas context unavailable");
    }
    const rgb = (color: string): [number, number, number] => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [red = 0, green = 0, blue = 0] = context.getImageData(
        0,
        0,
        1,
        1
      ).data;
      return [red, green, blue];
    };
    return {
      background: rgb(style.backgroundColor),
      foreground: rgb(style.color),
    };
  });
}

async function setTheme(page: Page, css: string, mode: "light" | "dark") {
  await page.locator("#brand-hover-check").evaluateAll((nodes) => {
    for (const node of nodes) {
      node.remove();
    }
  });
  const style = await page.addStyleTag({ content: css });
  await style.evaluate((node) => {
    if (node instanceof HTMLStyleElement) {
      node.id = "brand-hover-check";
    }
  });
  await page.locator("html").evaluate((element, nextMode) => {
    element.classList.remove("light", "dark");
    element.classList.add(nextMode);
    element.style.colorScheme = nextMode;
  }, mode);
}

async function checkButton(
  page: Page,
  button: Locator,
  label: string,
  expectedHover?: Rgb,
  hoverMustNotReduce = false
): Promise<number> {
  await page.mouse.move(0, 0);
  const rest = await sample(button);
  await button.hover();
  const hover = await sample(button);
  const restContrast = contrastRatio(rest.foreground, rest.background);
  const hoverContrast = contrastRatio(hover.foreground, hover.background);
  assert.ok(
    restContrast >= normalLabelMinimum,
    `${label} rests at ${restContrast.toFixed(2)}:1`
  );
  assert.ok(
    hoverContrast >= normalLabelMinimum,
    `${label} hovers at ${hoverContrast.toFixed(2)}:1`
  );
  if (hoverMustNotReduce) {
    assert.ok(
      hoverContrast >= restContrast,
      `${label} hover ${hoverContrast.toFixed(2)}:1 moves toward its label from ${restContrast.toFixed(2)}:1`
    );
  }
  if (expectedHover) {
    assert.deepEqual(
      hover.background,
      expectedHover,
      `${label} uses the explicit hover seed`
    );
  }
  return Math.min(restContrast, hoverContrast);
}

const showcase = await resolveShowcaseUrl(process.argv.at(2));
const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  await page.goto(`${showcase.url}/components/button`);
  await waitHydrated(page);
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  const table = page.getByRole("table", { name: "Button tones by variant" });
  const primary = table.locator(
    'button[data-tone="neutral"][data-variant="solid"]'
  );
  const brand = table.locator(
    'button[data-tone="brand"][data-variant="solid"]'
  );
  let minimum = Number.POSITIVE_INFINITY;
  let states = 0;

  const cases: ThemeCase[] = [
    ...Object.entries(presets).map(([label, preset]) => ({
      css: compileTheme(preset.values),
      label,
    })),
    ...paletteNames.map((palette) => ({
      css: compileTheme({
        ...defaultTheme,
        color: { ...defaultTheme.color, brand: palette, primary: "brand" },
      }),
      label: palette,
    })),
    ...[
      { brand: "#666666" },
      { brand: "#6357aa" },
      { brand: "#facc15" },
      { brand: "#f8f8f8", foreground: "#707070" },
      { brand: "#181818", foreground: "#888888" },
    ].map(({ brand: brandValue, foreground }) => ({
      css: `:root {
        --brand: ${brandValue};
        ${foreground ? `--brand-foreground: ${foreground};` : ""}
        --primary-seed: var(--brand);
        --primary-foreground-seed: var(--brand-foreground);
        --primary-hover-seed: var(--brand-hover);
      }`,
      hoverMustNotReduce: true,
      label: foreground ? `${brandValue}/${foreground}` : brandValue,
    })),
    {
      css: `:root {
        --brand: #666666;
        --brand-hover-seed: #222222;
        --primary-seed: var(--brand);
        --primary-foreground-seed: var(--brand-foreground);
        --primary-hover-seed: var(--brand-hover);
      }`,
      expectedHover: [34, 34, 34],
      label: "explicit",
    },
  ];

  for (const themeCase of cases) {
    for (const mode of ["light", "dark"] as const) {
      await setTheme(page, themeCase.css, mode);
      minimum = Math.min(
        minimum,
        await checkButton(
          page,
          primary,
          `${themeCase.label} ${mode} primary`,
          themeCase.expectedHover,
          themeCase.hoverMustNotReduce
        ),
        await checkButton(
          page,
          brand,
          `${themeCase.label} ${mode} brand`,
          themeCase.expectedHover,
          themeCase.hoverMustNotReduce
        )
      );
      states += 4;
    }
  }

  console.log(
    `Brand hover: ${states} rendered resting/hover states pass; minimum ${minimum.toFixed(2)}:1 across presets, palettes, direct overrides and an explicit seed.`
  );
} finally {
  await browser.close();
  await showcase.close();
}
