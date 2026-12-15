import { strict as assert } from "node:assert";

import type { Page } from "playwright-core";

import { waitHydrated } from "./wait-hydrated";

async function atWidth(page: Page, url: string, width: number) {
  await page.setViewportSize({ width, height: 568 });
  await page.goto(`${url}/components/button`);
  await waitHydrated(page);
  const nav = page.getByRole("navigation", { name: "Workbench" });
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (width < 768) {
    await menu.press("Enter");
    await menu.press("Escape");
    await nav.waitFor({ state: "hidden" });
    await menu.and(page.locator(":focus")).waitFor();
    await menu.press("Enter");
  }
  const input = nav.getByRole("searchbox", { name: "Find a page" });
  const allPages = await nav.getByRole("link").count();
  await input.fill("combobox");
  assert.deepEqual(await nav.getByRole("link").allTextContents(), ["Forms"]);
  await input.fill("edit settings");
  assert.deepEqual(await nav.getByRole("link").allTextContents(), [
    "Edit settings",
  ]);
  await input.fill("no-such-page-xyz");
  assert.equal(await nav.getByRole("link").count(), 0);
  assert.equal(await nav.getByRole("status").textContent(), "0 pages found");
  await input.and(page.locator(":focus")).waitFor();
  await input.press("Escape");
  assert.equal(await input.inputValue(), "");
  assert.equal(await nav.getByRole("link").count(), allPages);
  await input.fill("   ");
  assert.equal(await nav.getByRole("link").count(), allPages);
  await input.fill("solar icons");
  const icons = nav.getByRole("link", { name: "Icons", exact: true });
  const modifiedPopup = page.context().waitForEvent("page");
  await icons.click({
    modifiers: [process.platform === "darwin" ? "Meta" : "Control"],
  });
  const modifiedTab = await modifiedPopup;
  await modifiedTab.close();
  assert.equal(await input.inputValue(), "solar icons");
  assert.ok(await nav.isVisible());
  const middlePopup = page.context().waitForEvent("page");
  await icons.click({ button: "middle" });
  const middleTab = await middlePopup;
  await middleTab.close();
  assert.equal(await input.inputValue(), "solar icons");
  assert.ok(await nav.isVisible());
  if (width < 768) {
    await menu.press("Escape");
    await nav.waitFor({ state: "hidden" });
    await menu.press("Enter");
    assert.equal(await input.inputValue(), "solar icons");
    await page.setViewportSize({ width: 1280, height: 568 });
    await input.focus();
    await input.press("Escape");
    await input.press("Escape");
    await input.and(page.locator(":focus")).waitFor();
    assert.ok(await nav.isVisible());
    await page.setViewportSize({ width, height: 568 });
    await input.fill("solar icons");
  }
  await input.focus();
  await input.press("Tab");
  await nav
    .getByRole("link", { name: "Icons", exact: true })
    .and(page.locator(":focus"))
    .waitFor();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/primitives/icons");
  if (width < 768) {
    await nav.waitFor({ state: "hidden" });
    await menu.press("Enter");
  }
  assert.equal(await input.inputValue(), "");
  await input.fill("solar icons");
  await nav.getByRole("link", { name: "Icons", exact: true }).click();
  if (width < 768) {
    await nav.waitFor({ state: "hidden" });
    await menu.press("Enter");
  }
  assert.equal(await input.inputValue(), "");
  await input.focus();
  if (width < 768) {
    await input.press("Escape");
    await nav.waitFor({ state: "hidden" });
    await menu.and(page.locator(":focus")).waitFor();
  }
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  );
}

export async function showcaseDiscovery(page: Page, url: string) {
  await atWidth(page, url, 320);
  await atWidth(page, url, 390);
  await atWidth(page, url, 1280);
  console.log(
    "Showcase discovery: task and component queries, empty recovery, keyboard selection, route reset and mobile dismissal passed."
  );
}
