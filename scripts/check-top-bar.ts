import assert from "node:assert/strict";

import { chromium } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const server = await resolveShowcaseUrl(process.argv[2]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(`${server.url}/examples/feed`);
  await waitHydrated(page);
  page.setDefaultTimeout(5000);
  await page.getByRole("textbox", { name: "Search posts" }).waitFor();
  await page.getByRole("textbox", { name: "Search posts" }).fill("Yosemite");
  const nav = page.getByRole("navigation", { name: "Main", exact: true });
  assert.ok(await nav.isVisible());
  assert.equal(
    await nav
      .getByRole("link", { name: "Home", exact: true })
      .getAttribute("aria-current"),
    "page"
  );
  await page.setViewportSize({ width: 600, height: 900 });
  const toggle = page.getByRole("button", {
    name: "Main navigation",
    exact: true,
  });
  await toggle.waitFor({ state: "visible" });
  await waitHydrated(page);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Explore", exact: true }).waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () =>
      document.activeElement?.getAttribute("aria-label") === "Main navigation"
  );
  await toggle.click();
  await page.getByRole("menuitem", { name: "Explore", exact: true }).click();
  await page.getByRole("menu").waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 375, height: 900 });
  await page.getByRole("textbox", { name: "Search posts" }).fill("Sequoia");
  assert.equal(
    await page.getByRole("textbox", { name: "Search posts" }).inputValue(),
    "Sequoia"
  );
  await page
    .getByRole("button", { name: "Ynes Mexia account", exact: true })
    .click();
  await page
    .getByRole("menuitem", { name: "Preferences", exact: true })
    .waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("menu").waitFor({ state: "hidden" });
  await page.emulateMedia({ colorScheme: "dark" });
  await toggle.click();
  await page.getByRole("menuitem", { name: "Explore", exact: true }).focus();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("menu").waitFor({ state: "hidden" });
  await page.waitForFunction(
    () =>
      document.activeElement?.getAttribute("aria-current") === "page" &&
      document.activeElement.textContent === "Home"
  );
  await page.setViewportSize({ width: 375, height: 900 });
  await page.waitForFunction(
    () =>
      document.activeElement?.getAttribute("aria-label") === "Main navigation"
  );
  // A closed menu trigger also transfers focus when it disappears.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForFunction(
    () => document.activeElement?.textContent === "Home"
  );
  const search = page.getByRole("textbox", { name: "Search posts" });
  await search.focus();
  await page.setViewportSize({ width: 375, height: 900 });
  await toggle.waitFor({ state: "visible" });
  await waitHydrated(page);
  assert.ok(
    await search.evaluate((element) => element === document.activeElement)
  );
  // CSS owns the breakpoint, including root font sizing.
  await page.addStyleTag({ content: ":root { font-size: 8px; }" });
  await page.setViewportSize({ width: 850, height: 1000 });
  await nav.waitFor({ state: "visible" });
  await waitHydrated(page);
  assert.ok(
    await search.evaluate((element) => element === document.activeElement)
  );
  await page.setViewportSize({ width: 375, height: 900 });
  await toggle.waitFor({ state: "visible" });
  await waitHydrated(page);
  assert.ok(
    await search.evaluate((element) => element === document.activeElement)
  );
  // Explicitly releasing focus while a control is visible must stay released.
  await toggle.focus();
  await toggle.evaluate((element) => element.blur());
  await page.setViewportSize({ width: 850, height: 1000 });
  await nav.waitFor({ state: "visible" });
  await waitHydrated(page);
  assert.ok(
    await page.evaluate(() => document.activeElement === document.body)
  );
  const home = nav.getByRole("link", { name: "Home", exact: true });
  await home.focus();
  await home.evaluate((element) => element.blur());
  await page.setViewportSize({ width: 375, height: 900 });
  await toggle.waitFor({ state: "visible" });
  await waitHydrated(page);
  assert.ok(
    await page.evaluate(() => document.activeElement === document.body)
  );
  console.log(
    "top bar keyboard, menu selection, phone search and account passed"
  );
} finally {
  await browser.close();
  await server.close();
}
