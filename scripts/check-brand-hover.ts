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
import { tones } from "../packages/parks/src/lib/tone";
import { contrastRatio } from "../packages/parks/src/rules/contrast";
import type { Rgb } from "../packages/parks/src/rules/contrast";
import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

type Sample = {
  background: Rgb;
  foreground: Rgb;
  bareText: Rgb;
  backgroundCss: string;
  foregroundCss: string;
  solidCss: string;
  hoverCss: string;
  inkCss: string;
  inkAlpha: number;
  isolation: string;
  blend: string;
};
type ThemeCase = {
  css: string;
  expectedHover?: Rgb;
  hoverMustNotReduce?: boolean;
  allTones?: boolean;
  label: string;
};

// Solid Button labels use normal-sized text and are part of the published
// contrast inventory, so no component-specific exception applies.
const normalLabelMinimum = 4.5;

function sample(button: Locator): Promise<Sample> {
  return button.evaluate((element) => {
    const style = getComputedStyle(element);
    const label = element.querySelector(":scope > span");
    if (!label) {
      throw new Error("Solid Button fixture needs a trimmed label");
    }
    const labelStyle = getComputedStyle(label);
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("Canvas context unavailable");
    }
    const pixel = (): [number, number, number, number] => {
      const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(
        0,
        0,
        1,
        1
      ).data;
      return [red, green, blue, alpha];
    };
    const role = (name: string, property: "backgroundColor" | "color") => {
      const probe = document.createElement("span");
      probe.style[property] = `var(${name})`;
      element.append(probe);
      const value = getComputedStyle(probe)[property];
      probe.remove();
      return value;
    };
    const paint = (color: string, operation: GlobalCompositeOperation) => {
      context.globalCompositeOperation = operation;
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
    };
    const page = role("--background", "backgroundColor");
    const solidCss = role("--button-solid", "backgroundColor");
    const hoverCss = role("--button-solid-hover", "backgroundColor");
    const inkCss = role("--button-solid-ink", "color");

    context.clearRect(0, 0, 1, 1);
    context.globalAlpha = 1;
    paint(page, "source-over");
    paint(style.backgroundColor, "source-over");
    const [backgroundRed, backgroundGreen, backgroundBlue] = pixel();
    context.clearRect(0, 0, 1, 1);
    paint(style.backgroundColor, "source-over");
    paint(labelStyle.color, "screen");
    paint(page, "destination-over");
    const [foregroundRed, foregroundGreen, foregroundBlue] = pixel();

    context.clearRect(0, 0, 1, 1);
    paint(labelStyle.color, "source-over");
    const inkAlpha = pixel().at(3) ?? 0;

    // Raw text nodes paint with the host colour, without Screen.
    paint(style.backgroundColor, "copy");
    paint(style.color, "source-over");
    paint(page, "destination-over");
    const [r, g, b] = pixel();
    return {
      bareText: [r, g, b],
      background: [backgroundRed, backgroundGreen, backgroundBlue],
      foreground: [foregroundRed, foregroundGreen, foregroundBlue],
      backgroundCss: style.backgroundColor,
      foregroundCss: labelStyle.color,
      solidCss,
      hoverCss,
      inkCss,
      inkAlpha: inkAlpha / 255,
      isolation: style.isolation,
      blend: labelStyle.mixBlendMode,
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
  assert.equal(
    rest.backgroundCss,
    rest.solidCss,
    `${label} uses --button-solid`
  );
  assert.equal(
    hover.backgroundCss,
    hover.hoverCss,
    `${label} uses --button-solid-hover`
  );
  for (const state of [rest, hover]) {
    assert.equal(
      state.foregroundCss,
      state.inkCss,
      `${label} uses --button-solid-ink`
    );
    assert.ok(
      contrastRatio(state.bareText, state.background) >= normalLabelMinimum,
      `${label} keeps unwrapped text readable`
    );
    assert.equal(state.isolation, "isolate", `${label} isolates the Button`);
    assert.equal(state.blend, "screen", `${label} screens the trimmed label`);
    assert.ok(
      Math.abs(state.inkAlpha - 0.95) <= 1 / 255,
      `${label} ink has 95% alpha`
    );
  }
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

async function checkIcon(button: Locator, label: string) {
  const result = await button.evaluate((element) => {
    const icon = element.querySelector(":scope > svg");
    if (!icon) {
      throw new Error("Solid icon Button fixture needs a direct SVG child");
    }
    const probe = document.createElement("span");
    probe.style.color = "var(--button-solid-ink)";
    element.append(probe);
    const ink = getComputedStyle(probe).color;
    probe.remove();
    return {
      blend: getComputedStyle(icon).mixBlendMode,
      color: getComputedStyle(icon).color,
      ink,
      isolation: getComputedStyle(element).isolation,
    };
  });
  assert.equal(result.isolation, "isolate", `${label} isolates the Button`);
  assert.equal(result.blend, "screen", `${label} screens the icon`);
  assert.equal(
    result.color,
    result.ink,
    `${label} icon uses --button-solid-ink`
  );
}

const showcase = await resolveShowcaseUrl(process.argv.at(2));
const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  await page.goto(`${showcase.url}/components/button`);
  await waitHydrated(page);
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  const table = page.getByRole("table", { name: "Button tones by variant" });
  const icon = page
    .getByRole("table", { name: "Button variants by shape" })
    .locator('button[data-variant="solid"][aria-label]')
    .first();
  let minimum = Number.POSITIVE_INFINITY;
  let states = 0;

  const cases: ThemeCase[] = [
    ...Object.entries(presets).map(([label, preset]) => ({
      allTones: true,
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
        --primary-button-hover-seed: var(--brand-hover-seed);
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
        --primary-button-hover-seed: var(--brand-hover-seed);
      }`,
      expectedHover: [34, 34, 34],
      label: "explicit",
    },
  ];

  await checkIcon(icon, "solid icon Button");
  for (const themeCase of cases) {
    for (const mode of ["light", "dark"] as const) {
      await setTheme(page, themeCase.css, mode);
      const checkedTones = themeCase.allTones
        ? tones
        : (["neutral", "brand"] as const);
      for (const tone of checkedTones) {
        const button = table.locator(
          `button[data-tone="${tone}"][data-variant="solid"]`
        );
        minimum = Math.min(
          minimum,
          await checkButton(
            page,
            button,
            `${themeCase.label} ${mode} ${tone}`,
            tone === "neutral" || tone === "brand"
              ? themeCase.expectedHover
              : undefined,
            themeCase.hoverMustNotReduce &&
              (tone === "neutral" || tone === "brand")
          )
        );
        states += 2;
      }
    }
  }

  console.log(
    `Solid Button: ${states} rendered resting/hover states pass; minimum ${minimum.toFixed(2)}:1 across all tones, presets, palettes, direct overrides and an explicit brand hover seed.`
  );
} finally {
  await browser.close();
  await showcase.close();
}
