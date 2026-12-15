import assert from "node:assert/strict";

import { chromium } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";

const showcase = await resolveShowcaseUrl(process.argv[2]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(`${showcase.url}/fixtures/registry-extension`);
  const question = page.getByRole("radio", { name: "River" });
  await question.focus();
  await page.keyboard.press("Space");
  assert.equal(
    await page.locator(":focus").getAttribute("aria-label"),
    "Which trail?"
  );
  await page.getByText("Saving answer…", { exact: true }).waitFor();
  assert.equal(await question.isDisabled(), true);
  assert.equal(await page.getByText("Attempts 1", { exact: true }).count(), 1);
  await page.getByRole("button", { name: "Fail answer", exact: true }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Your answer could not be saved" })
    .waitFor();
  assert.equal(await question.isChecked(), true);
  await page.getByRole("button", { name: "Retry answer", exact: true }).click();
  assert.equal(await page.getByText("Attempts 2", { exact: true }).count(), 1);
  await page.getByRole("button", { name: "Save answer", exact: true }).click();
  await page
    .getByText("Saving answer…", { exact: true })
    .waitFor({ state: "hidden" });
  await page
    .getByRole("alert")
    .filter({ hasText: "Your answer could not be saved" })
    .waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Answered", exact: true }).click();
  await page
    .getByRole("button", { name: "Muir: Which trail?", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await page
    .getByRole("button", { name: "Muir: What should we bring?", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Your reply" })
    .fill("Water and layers");
  await page.getByRole("button", { name: "Send reply", exact: true }).click();
  await page.getByRole("button", { name: "Fail answer", exact: true }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Your answer could not be saved" })
    .waitFor();
  assert.equal(
    await page.getByRole("textbox", { name: "Your reply" }).inputValue(),
    "Water and layers"
  );
  await page
    .getByRole("textbox", { name: "Your reply" })
    .fill("Water and a map");
  await page.getByRole("button", { name: "Retry answer", exact: true }).click();
  assert.equal(
    await page.getByText("Received Water and a map", { exact: true }).count(),
    1
  );
  await page.getByRole("button", { name: "Save answer", exact: true }).click();
  await page
    .getByText("Saving answer…", { exact: true })
    .waitFor({ state: "hidden" });
  await page
    .getByRole("alert")
    .filter({ hasText: "Your answer could not be saved" })
    .waitFor({ state: "hidden" });
  await page
    .getByRole("textbox", { name: "Your reply" })
    .fill("An unsaved edit");
  assert.equal(await page.getByText("Sent", { exact: true }).count(), 0);
  await page.getByRole("button", { name: "Send reply", exact: true }).click();
  await page.getByRole("button", { name: "Save answer", exact: true }).click();
  await page
    .getByText("Saving answer…", { exact: true })
    .waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Load answer", exact: true }).click();
  assert.equal(
    await page.getByRole("textbox", { name: "Your reply" }).inputValue(),
    "External answer"
  );
  await page
    .getByRole("button", { name: "Use synchronous save", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Muir: Which trail?", exact: true })
    .click();
  const summit = page.getByRole("radio", { name: "Summit" });
  await summit.focus();
  await page.keyboard.press("Space");
  assert.equal(
    await summit.evaluate((element) => document.activeElement === element),
    true
  );
  assert.equal(await summit.isChecked(), true);
  await page
    .getByRole("navigation", { name: "Sequoia secondary", exact: true })
    .first()
    .getByRole("link", { name: "Help", exact: true })
    .waitFor();
  await page.setViewportSize({ width: 320, height: 568 });
  // Resizing animates the docked sidebar away before the phone layout settles.
  await page.waitForFunction(
    () => document.documentElement.scrollWidth === 320
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    320
  );
  const show = page
    .locator("[data-shell]")
    .locator('button[aria-label="Show sidebar"]:not([inert] *)');
  await show.filter({ visible: true }).first().click();
  await page
    .getByText("Saved trails", { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
  await page.keyboard.press("Escape");
  console.log(
    "Registry extensions: rejected answers retain drafts, retries commit, footer links and section render at phone width"
  );
} finally {
  await browser.close();
  await showcase.close();
}
