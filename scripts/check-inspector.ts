/* eslint-disable no-await-in-loop -- Each step drives one shared page and must finish before the next. */
/**
 * Rendered check for the theme inspector (/primitives/inspector).
 *
 * - The solid brand Button's fill trace reaches the brand seeds; its label
 *   reaches the shared light foreground.
 * - Every measured trace row agrees with the browser.
 * - Editing a seed updates the affected components and their previews.
 * - The exported CSS round-trips: re-parsed and re-measured, every role matches.
 * - The PARK-105 #facc15 case reports a measured label/fill ratio.
 * - Keyboard: every tab stop in the inspector is reached and visible, in light
 *   and dark, at 1280 and 320 px, with no horizontal page overflow.
 *
 *   bun scripts/check-inspector.ts [url]
 */
import { strict as assert } from "node:assert";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

import { paletteNames } from "../packages/parks/src/lib/palette";
import { checkBlendLab } from "./check-blend-lab";
import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const route = "/primitives/inspector";
const editedBrand = "#2f6b4f";

async function open(page: Page, url: string) {
  await page.goto(`${url}${route}`);
  await waitHydrated(page);
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await page.locator("[data-trace-summary]").waitFor();
  await page.locator("[data-state-row]").first().waitFor();
}

async function checkScreenFills(page: Page) {
  const panel = page.locator('[data-inspector-panel="screen-fills"]');
  const cells = panel.locator("[data-fill-path]");
  await cells.nth(paletteNames.length * 2 - 1).waitFor();
  assert.deepEqual(
    await panel
      .locator("[data-screen-palette]")
      .evaluateAll((rows) =>
        rows.map(
          (row) => row instanceof HTMLElement && row.dataset.screenPalette
        )
      ),
    [...paletteNames]
  );
  for (const text of await cells.allInnerTexts()) {
    const ratios = text
      .match(/[0-9.]+:1/gu)
      ?.map((value) => Number(value.slice(0, -2)));
    assert.ok(ratios?.length === 2 && Math.min(...ratios) >= 4.5, text);
  }
  const unchanged = await cells
    .filter({ has: page.getByText(/^0% /u) })
    .evaluateAll((items) =>
      items.map((item) => {
        const original = item
          .closest("[data-screen-palette]")
          ?.querySelector("h3")
          ?.textContent?.match(/#[0-9a-f]{6}/u)?.[0];
        return Boolean(
          original &&
          item.textContent?.includes(original) &&
          item.textContent.includes("ΔE 0.000")
        );
      })
    );
  assert.ok(
    unchanged.length > 0 && unchanged.every(Boolean),
    "Zero adjustment must preserve the original sRGB fill"
  );
  const orange = panel.locator('[data-screen-palette="orange"]');
  const mix = orange.locator('[data-fill-path="mix"]');

  const fill = () => mix.getByText(/^#/u).textContent();
  const rest = await fill();
  assert.ok(rest);
  await page
    .locator('[data-blend-result="screen"]')
    .getByText(rest, { exact: true })
    .first()
    .waitFor();
  const [mixed, adjusted] = await orange.getByText(/^C /u).allTextContents();
  assert.ok(Number(adjusted?.slice(2)) > Number(mixed?.slice(2)));
  assert.equal(
    await panel
      .locator('[data-screen-palette="neutral"]')
      .getByText(/^0%/u)
      .count(),
    2
  );
  const hover = panel.getByRole("button", { name: "Show hover fills" });
  await hover.click();
  assert.notEqual(await fill(), rest);
  await hover.click();
  assert.equal(await fill(), rest);
  console.log(
    "Screen fills: both paths across all palettes, chroma, unchanged neutral and hover passed."
  );
}

async function checkLabels(page: Page) {
  const panel = page.locator('[data-inspector-panel="labels"]');
  const orange = panel.locator('[data-label-palette="orange"]');
  const preview = orange.locator('[data-label-choice="Light"] button').first();
  const auto = orange.locator('[data-label-choice="Auto"] button').first();
  const shipped = await auto.locator("span").evaluate((label) => {
    const color = getComputedStyle(label).color;
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) {
      return { alpha: 0, blend: "" };
    }
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return {
      alpha: context.getImageData(0, 0, 1, 1).data[3] ?? 0,
      blend: getComputedStyle(label).mixBlendMode,
    };
  });
  assert.equal(shipped.blend, "screen");
  assert.ok(
    shipped.alpha === 242 || shipped.alpha === 243,
    `Auto ink alpha is ${shipped.alpha}/255, expected 95%`
  );
  assert.equal(
    await preview
      .locator("span")
      .evaluate((label) => getComputedStyle(label).mixBlendMode),
    "normal"
  );
  const fill = () =>
    preview.evaluate((button) => getComputedStyle(button).backgroundColor);
  await preview.waitFor();
  const rest = await fill();
  assert.ok(rest);
  await preview.hover();
  const hover = await fill();
  assert.notEqual(hover, rest);
  const pin = panel.getByRole("button", { name: "Pin hover" });
  await pin.click();
  assert.equal(await fill(), hover);
  await pin.click();
  assert.equal(await fill(), rest);
  await panel.getByRole("combobox").click();
  await page.getByRole("option", { name: "All palettes" }).click();
  const cells = panel.locator("[data-label-choice]");
  await cells.nth(paletteNames.length * 6 - 1).waitFor();
  for (const ink of ["#fafafa", "#ffffff"]) {
    if (ink === "#ffffff") {
      await panel.getByText("White", { exact: true }).click();
    }
    await orange.getByText(`Ink ${ink}`, { exact: true }).first().waitFor();
    for (const palette of paletteNames) {
      const group = panel.locator(`[data-label-palette="${palette}"]`);
      for (const mode of ["light", "dark"]) {
        const row = group.locator(`[data-inspector-scope="base-${mode}"]`);
        const choices = await row
          .locator("[data-label-choice]")
          .allTextContents();
        assert.equal(choices.length, 3);
        assert.ok(choices[1]?.includes(ink));
        assert.ok(choices[2]?.includes("#171717"));
        for (const text of choices) {
          assert.doesNotMatch(text, /Below/u);
          assert.match(text, /\d+\.\d+:1 \/ \d+\.\d+:1/u);
        }
      }
    }
  }
  // Neutral steps depend on the inspector preset, even when the page
  // outside the inspector keeps the original theme.
  const neutral = panel.locator(
    '[data-label-palette="neutral"] [data-label-choice="Auto"] button'
  );
  const fills = () =>
    neutral.evaluateAll((buttons) =>
      buttons.map((button) => getComputedStyle(button).backgroundColor)
    );
  const initial = await fills();
  await page.getByText("Linear-like", { exact: true }).first().click();
  await page.waitForFunction((previous) => {
    const buttons = document.querySelectorAll(
      '[data-label-palette="neutral"] [data-label-choice="Auto"] button'
    );
    return (
      buttons.length === 2 &&
      [...buttons].every(
        (button, index) =>
          getComputedStyle(button).backgroundColor !== previous[index]
      )
    );
  }, initial);

  console.log(
    `Label comparison: ${paletteNames.length} palettes, both modes, near-white, white and pinned hover passed.`
  );
}

async function traceTokens(page: Page, tab: string) {
  await page.getByRole("tab", { name: tab, exact: true }).click();
  const rows = page.locator("[data-trace-row]");
  await rows.first().waitFor();
  return rows.evaluateAll((elements) =>
    elements.map((element) =>
      element instanceof HTMLElement
        ? {
            token: element.dataset.token ?? "",
            agree: element.dataset.agree ?? "",
          }
        : { token: "", agree: "" }
    )
  );
}

async function checkTraces(page: Page) {
  let measured = 0;
  for (const tab of ["Fill", "Label", "Hover", "Focus ring"]) {
    const rows = await traceTokens(page, tab);
    const differ = rows.filter((row) => row.agree === "differ");
    assert.deepEqual(differ, [], `${tab}: trace and browser disagree`);
    measured += rows.filter((row) => row.agree === "agree").length;
    if (tab === "Fill") {
      const tokens = new Set(rows.map((row) => row.token));
      for (const seed of ["--color-brand-500", "--color-brand-600"]) {
        assert.ok(tokens.has(seed), `${tab} trace does not reach ${seed}`);
      }
      assert.ok(tokens.has("--brand"), `${tab} trace misses --brand`);
    } else if (tab === "Label") {
      const tokens = new Set(rows.map((row) => row.token));
      assert.ok(
        tokens.has("--button-solid-ink"),
        `${tab} trace misses --button-solid-ink`
      );
      assert.ok(
        tokens.has("--foreground-light"),
        `${tab} trace misses --foreground-light`
      );
    }
  }
  assert.ok(measured > 0, "No trace rows were measured");
  return measured;
}

const previewFill = (page: Page) =>
  page
    .locator('[data-inspector-scope="edit-light"] [data-preview-button]')
    .first()
    .evaluate((element) => getComputedStyle(element).backgroundColor);

async function checkEdit(page: Page) {
  const before = await previewFill(page);
  await page.locator('[data-seed="--brand"] input').fill(editedBrand);
  await page.locator("[data-affected-component=button]").waitFor();
  const after = await previewFill(page);
  assert.notEqual(after, before, "Editing --brand did not change the preview");
  const moved = await page.locator("[data-moved]").count();
  assert.ok(moved > 0, "No affected role was marked as moved");
  const components = await page
    .locator("[data-affected-component]")
    .allTextContents();
  return { before, after, moved, components: components.length };
}

async function checkExport(page: Page) {
  const code = await page.locator("[data-export]").getAttribute("data-export");
  assert.ok(
    code?.includes(`--brand: ${editedBrand}`),
    "Export does not contain the edited seed"
  );
  await page.locator('[data-round-trip="match"]').waitFor();
  const rows = await page.locator("[data-trip-role]").count();
  const matches = await page.locator("[data-trip-role][data-matches]").count();
  assert.ok(rows > 0, "Round trip compared no roles");
  assert.equal(matches, rows, "Round trip: some roles differ");
  return rows;
}

async function checkYellow(page: Page) {
  await page.locator('[data-brand-case="#facc15"]').click();
  await page.locator('[data-seed="--brand"][data-edited]').waitFor();
  const ratios = await page
    .locator("[data-state-row]")
    .first()
    .locator("[data-contrast]")
    .evaluateAll((elements) =>
      elements.map((element) =>
        element instanceof HTMLElement
          ? Number(element.dataset.contrast)
          : Number.NaN
      )
    );
  assert.equal(ratios.length, 2, "#facc15: expected a light and a dark ratio");
  for (const ratio of ratios) {
    assert.ok(Number.isFinite(ratio) && ratio >= 1, `#facc15 ratio ${ratio}`);
  }
  return ratios;
}

async function checkKeyboard(
  page: Page,
  width: number,
  scheme: "light" | "dark"
) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  await open(page, process.env.INSPECTOR_URL ?? "");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(
    overflow <= 0,
    `${width}px ${scheme}: page overflows by ${overflow}px`
  );
  // Mark every element that should take focus; scroll containers that the
  // browser makes focusable (a table wider than 320px) are extra stops.
  const expected = await page.locator("[data-inspector]").evaluate((root) => {
    const selector =
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const stops = [...root.querySelectorAll(selector)].filter((element) => {
      const box = element.getBoundingClientRect();
      return (
        element.getAttribute("tabindex") !== "-1" &&
        !element.closest("[aria-hidden=true], [hidden], [inert]") &&
        box.width > 0 &&
        box.height > 0
      );
    });
    for (const [index, element] of stops.entries()) {
      if (element instanceof HTMLElement) {
        element.dataset.tabStop = String(index);
      }
    }
    return stops.length;
  });
  await page.locator("[data-inspector] [role=group] button").first().focus();
  const reached = new Set<string>(["0"]);
  let extra = 0;
  for (let step = 0; step < expected + 60; step += 1) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(() => {
      const active = document.activeElement;
      const box = active?.getBoundingClientRect();
      return {
        inside: Boolean(active?.closest("[data-inspector]")),
        stop:
          active instanceof HTMLElement
            ? (active.dataset.tabStop ?? null)
            : null,
        // A code block scrolls inside its shadow root; its host takes focus.
        scroller: [active, active?.shadowRoot?.activeElement].some(
          (element) => element && element.scrollWidth > element.clientWidth
        ),
        tag: active?.outerHTML.slice(0, 200) ?? "",
        visible: Boolean(box && box.width > 0 && box.height > 0),
      };
    });
    if (!state.inside) {
      break;
    }
    assert.ok(
      state.visible,
      `${width}px ${scheme}: focus landed on a hidden element`
    );
    if (state.stop === null) {
      assert.ok(
        state.scroller,
        `${width}px ${scheme}: focus landed on an unexpected element: ${state.tag}`
      );
      extra += 1;
    } else {
      reached.add(state.stop);
    }
  }
  assert.equal(
    reached.size,
    expected,
    `${width}px ${scheme}: reached ${reached.size} of ${expected} tab stops`
  );
  return { reached: reached.size, extra };
}

const showcase = await resolveShowcaseUrl(process.argv.at(2));
process.env.INSPECTOR_URL = showcase.url;
const browser = await chromium.launch();

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await open(page, showcase.url);
  await page.locator("[data-blend-min]").nth(1).waitFor();
  await checkScreenFills(page);
  await checkBlendLab(page);
  await checkLabels(page);
  await open(page, showcase.url);
  const measured = await checkTraces(page);
  const edit = await checkEdit(page);
  const trip = await checkExport(page);
  const yellow = await checkYellow(page);
  await page
    .locator('[data-seed="--brand-hover-seed"] input')
    .fill("rgb(0 0 0 / 57%)");
  await page.locator('[data-seed="--brand-hover-seed"][data-edited]').waitFor();
  const hover = page
    .locator('[data-state-row="hover"] [data-contrast]')
    .first();
  const hoverRatio = Number(await hover.getAttribute("data-contrast"));
  assert.ok(
    hoverRatio > 4 && hoverRatio < 4.5,
    `Isolated translucent hover should fail, got ${hoverRatio}`
  );
  console.log(`Trace: ${measured} measured rows agree with the browser.`);
  console.log(
    `Edit: --brand ${editedBrand} moved ${edit.moved} roles across ${edit.components} components (preview ${edit.before} -> ${edit.after}).`
  );
  console.log(`Export: ${trip} roles round-trip.`);
  console.log(
    `#facc15: resting label/fill ${yellow.map((ratio) => `${ratio}:1`).join(" light, ")} dark.`
  );
  for (const width of [1280, 320]) {
    for (const scheme of ["light", "dark"] as const) {
      const stops = await checkKeyboard(page, width, scheme);
      console.log(
        `Keyboard ${width}px ${scheme}: ${stops.reached} tab stops reached, plus ${stops.extra} scrollable regions.`
      );
    }
  }
  console.log("Theme inspector: ok");
} finally {
  await browser.close();
  await showcase.close();
}
