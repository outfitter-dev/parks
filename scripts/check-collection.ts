/**
 * Exercises the Manage a collection pattern in light and dark: the keyboard
 * path from filter to selection to a bulk action, focus when the list changes
 * under it, a bulk action that fails part-way, a late response for a permit
 * the reader left, the open permit disappearing, and the 320px layout.
 *
 *   bun scripts/check-collection.ts [url]
 */
import { strict as assert } from "node:assert";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const showcase = await resolveShowcaseUrl(process.argv.at(2));
const browser = await chromium.launch();

async function setMode(page: Page, mode: "light" | "dark") {
  await page.locator("html").evaluate((element, next) => {
    element.classList.remove("light", "dark");
    element.classList.add(next);
    element.style.colorScheme = next;
  }, mode);
}

async function noOverflow(page: Page, label: string) {
  const widths = await page.evaluate(() => {
    const main = document.querySelector("main");
    return {
      document: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
      main: main ? main.scrollWidth - main.clientWidth : 0,
    };
  });
  assert.ok(
    widths.document <= widths.viewport && widths.main <= 0,
    `${label}: no horizontal overflow (${JSON.stringify(widths)})`
  );
}

async function check(page: Page, mode: "light" | "dark") {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${showcase.url}/patterns/manage-collection`);
  await waitHydrated(page);
  await setMode(page, mode);

  const main = page.locator("main");
  const focused = page.locator(":focus");
  const rows = main
    .getByRole("list", { name: "Permits" })
    .getByRole("listitem");
  const count = main.getByRole("status").filter({ hasText: /^Showing/u });
  const message = main.getByRole("status").nth(1);
  const button = (name: string) =>
    main.getByRole("button", { name, exact: true });
  const checkbox = (name: string) =>
    main.getByRole("checkbox", { name, exact: true });
  const search = main.getByRole("textbox", { name: "Search permits" });
  const selectAll = checkbox("Select all shown");
  const failNext = checkbox(
    "Fail Grand Canyon permits on the next action (demo only)"
  );
  const reset = async () => {
    await button("Reset").click();
    await message.filter({ hasText: "Example reset." }).waitFor();
  };

  assert.equal(await rows.count(), 8);
  assert.equal(await count.textContent(), "Showing 8 of 8 permits");

  // Keyboard: filter, select all, bulk close.
  await search.focus();
  await page.keyboard.press("Tab");
  await button("All").and(focused).waitFor();
  await page.keyboard.press("ArrowRight");
  await button("Open").and(focused).waitFor();
  await page.keyboard.press("Space");
  assert.equal(await button("Open").getAttribute("aria-pressed"), "true");
  await count.filter({ hasText: "Showing 6 of 8 permits" }).waitFor();
  assert.equal(await rows.count(), 6);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await selectAll.and(focused).waitFor();
  await page.keyboard.press("Space");
  await main.getByText("6 selected", { exact: true }).waitFor();
  await page.keyboard.press("Tab");
  await button("Close").and(focused).waitFor();
  await page.keyboard.press("Enter");
  await message.filter({ hasText: "Closed 6 permits." }).waitFor();
  await main
    .getByRole("heading", { level: 3, name: "No permits match" })
    .waitFor();
  // Every focusable control around the list disabled or left: recovery wins.
  await button("Clear filters").and(focused).waitFor();
  await page.keyboard.press("Enter");
  await search.and(focused).waitFor();
  assert.equal(await rows.count(), 8);

  // The list changes under focus: focus moves to the next surviving permit.
  await reset();
  await button("Open").click();
  await checkbox("Select Gertrude Bell").check();
  await checkbox("Select John Muir").check();
  await button("Close").click();
  await button("John Muir").focus();
  await message.filter({ hasText: "Closed 2 permits." }).waitFor();
  await button("Enos Mills").and(focused).waitFor();

  // Partial failure: failed permits stay selected and Retry finishes them.
  await reset();
  await button("Open").click();
  await failNext.check();
  await selectAll.press("Space");
  await button("Close").press("Enter");
  await message
    .filter({ hasText: "Closed 4 of 6 permits. 2 failed and stay selected." })
    .waitFor();
  const alert = main.locator("[data-slot=alert]");
  await alert.filter({ hasText: "Mary Kingsley, Ynes Mexia" }).waitFor();
  assert.equal(await rows.count(), 2);
  assert.ok(await checkbox("Select Mary Kingsley").isChecked());
  assert.ok(await checkbox("Select Ynes Mexia").isChecked());
  assert.equal(await failNext.isChecked(), false, "the failure is one-shot");
  await button("Close").and(focused).waitFor();
  await button("Retry").press("Enter");
  await message.filter({ hasText: "Closed 2 permits." }).waitFor();
  await alert.waitFor({ state: "detached" });
  await button("Clear filters").and(focused).waitFor();

  // A late response for a permit the reader left must not land.
  await reset();
  await button("Matthew Henson").click();
  await button("Mary Kingsley").click();
  const detail = main.getByRole("region", { name: "Permit details" });
  await detail.getByText("Havasupai Gardens", { exact: false }).waitFor();
  await page.waitForTimeout(1900);
  await detail
    .getByRole("heading", { level: 3, name: "Mary Kingsley" })
    .waitFor();
  assert.equal(
    await detail.locator("[data-notes]").getAttribute("data-notes"),
    "P-1045"
  );
  await button("Mary Kingsley").and(focused).waitFor();

  // The open permit is archived: the pane says so and focus stays in the list.
  await button("Archive permit").press("Enter");
  await message
    .filter({
      hasText: "Mary Kingsley's permit was archived and its details closed.",
    })
    .waitFor();
  await button("Gertrude Bell").and(focused).waitFor();
  await button("Restore Mary Kingsley's permit").click();
  await detail
    .getByRole("heading", { level: 3, name: "Mary Kingsley" })
    .and(focused)
    .waitFor();

  // A filter hides the open permit.
  await button("Closed").click();
  await message
    .filter({ hasText: "Mary Kingsley's permit is hidden by the filters" })
    .waitFor();
  await button("Show Mary Kingsley's permit").waitFor();

  // 320px: the list and the detail take turns, and nothing overflows.
  await reset();
  await page.setViewportSize({ width: 320, height: 700 });
  await noOverflow(page, `${mode} 320px list`);
  await button("John Muir").press("Enter");
  await detail
    .getByRole("heading", { level: 3, name: "John Muir" })
    .and(focused)
    .waitFor();
  await rows.first().waitFor({ state: "hidden" });
  await noOverflow(page, `${mode} 320px detail`);
  await button("All permits").press("Enter");
  await button("John Muir").and(focused).waitFor();
  await noOverflow(page, `${mode} 320px list after detail`);

  console.log(
    `Manage a collection (${mode}): keyboard bulk flow, focus continuity, partial failure, stale response, disappearing permit and 320px layout passed.`
  );
}

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  await check(page, "light");
  await check(page, "dark");
} finally {
  await browser.close();
  await showcase.close();
}
