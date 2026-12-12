import { strict as assert } from "node:assert";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Locator, Page } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const showcase = await resolveShowcaseUrl(process.argv[2]);
const base = showcase.url;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const menuItem = (page: Page, name: string | RegExp) =>
  page.getByRole("menuitem", { name, exact: true });

async function focused(locator: Locator) {
  await locator.and(locator.page().locator(":focus")).waitFor();
}

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
  });
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(30_000);
  const issues: Error[] = [];
  page.on("pageerror", (error) => issues.push(error));
  const go = async (section: string) => {
    await page.goto(`${base}/components/${section}`, { waitUntil: "load" });
    await waitHydrated(page);
  };

  await go("menus");
  const thread = button(page, "Thread actions");
  const mute = menuItem(page, "Mute for");
  const hour = menuItem(page, "1 hour");
  await thread.press("Enter");
  await mute.press("ArrowRight");
  await hour.waitFor();
  const disabled = menuItem(page, "15 minutes");
  assert.equal(await disabled.getAttribute("aria-disabled"), "true");
  await disabled.press("Enter");
  await hour.waitFor();
  await page.keyboard.press("Escape");
  await hour.waitFor({ state: "hidden" });
  await focused(mute);
  await mute.press("ArrowRight");
  await hour.press("Enter");
  await mute.waitFor({ state: "hidden" });
  await focused(thread);

  await button(page, "Show in feed").click();
  const digests = page.getByRole("menuitemcheckbox", { name: "Digests" });
  await digests.click();
  await digests.and(page.locator('[aria-checked="true"]')).waitFor();
  await page.keyboard.press("Escape");
  await digests.waitFor({ state: "hidden" });
  await button(page, /Bartram.*s mode/u).click();
  const muted = page.getByRole("menuitemradio", { name: "Muted" });
  await muted.click();
  await muted.and(page.locator('[aria-checked="true"]')).waitFor();
  await page.keyboard.press("Escape");
  await muted.waitFor({ state: "hidden" });

  const rerun = button(page, "Re-run");
  const tip = page.getByRole("tooltip").filter({
    hasText: "Re-run the last delivery",
  });
  await rerun.hover();
  await tip.waitFor();
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  await rerun.focus();
  await tip.waitFor();
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  await rerun.waitFor();
  console.log(
    "Menu: nested Escape, disabled items, selection, check/radio. Tooltip: pointer, focus, Escape, independent name."
  );

  await go("forms");
  const agent = page.getByRole("combobox", { name: "Agent", exact: true });
  const agentControls = page.locator("[data-slot=input-group]").filter({
    has: agent,
  });
  const showOptions = agentControls.getByRole("button", {
    name: "Show options",
    exact: true,
  });
  const clear = agentControls.getByRole("button", {
    name: "Clear",
    exact: true,
  });
  await showOptions.waitFor();
  await clear.waitFor({ state: "hidden" });
  await agent.fill("mardy");
  const mardy = page.getByRole("option", { name: "Mardy", exact: true });
  await mardy.waitFor();
  assert.equal(await page.getByRole("option").count(), 1);
  await agent.press("ArrowDown");
  await mardy.and(page.locator("[data-highlighted]")).waitFor();
  await focused(agent);
  await agent.press("Enter");
  await agent.and(page.locator("input")).evaluate((input) => {
    if (!(input instanceof HTMLInputElement) || input.value !== "Mardy") {
      throw new Error("Selecting a combobox item must fill the input");
    }
  });
  await clear.waitFor();
  assert.equal(await showOptions.count(), 0, "Clear replaces Show options");
  await clear.click();
  await focused(agent);
  assert.equal(await agent.inputValue(), "");
  await clear.waitFor({ state: "hidden" });
  await showOptions.click();
  await mardy.waitFor();
  await agent.press("Escape");
  await mardy.waitFor({ state: "hidden" });
  await focused(agent);
  await agent.fill("not-an-agent");
  await page.getByText("No agent by that name.").waitFor();
  await agent.press("Escape");
  await page.getByText("No agent by that name.").waitFor({ state: "hidden" });
  await focused(agent);
  const channels = page.getByRole("combobox", {
    name: "Channels",
    exact: true,
  });
  const channelGroup = page.locator("[data-slot=channel-picker]");
  const defaultRemove = button(page, "Remove outfitter");
  const blankRemove = button(page, "Remove signals");
  const customRemove = button(page, "Remove Zion channel");
  await defaultRemove.waitFor();
  await customRemove.waitFor();
  await blankRemove.focus();
  await blankRemove.press("Enter");
  await blankRemove.waitFor({ state: "hidden" });
  assert.equal(
    await channelGroup.getAttribute("data-parent-clicked"),
    null,
    "keyboard chip removal does not trigger an ancestor click action"
  );
  await focused(channels);
  const lockedChannels = page.getByRole("combobox", {
    name: "Locked channels",
  });
  const lockedRemove = button(page, "Remove yosemite");
  assert.equal(await lockedChannels.isDisabled(), true);
  assert.equal(await lockedRemove.isDisabled(), true);
  await lockedRemove.press("Enter");
  await lockedRemove.waitFor();
  await channels.fill("toolkit");
  await page.getByRole("option", { name: "toolkit", exact: true }).click();
  await channelGroup.evaluate((element) => {
    element.dataset.parentClicked = "false";
  });
  const remove = button(page, "Remove toolkit");
  await remove.click();
  await remove.waitFor({ state: "hidden" });
  assert.equal(
    await channelGroup.getAttribute("data-parent-clicked"),
    "false",
    "chip removal does not trigger an ancestor click action"
  );
  await focused(channels);
  console.log(
    "Combobox: filter, select, default/custom/blank remove names, keyboard removal, disabled chips, event isolation and input focus."
  );

  await go("badge");
  const defaultDismiss = button(page, "Remove Yosemite");
  const customDismiss = button(page, "Remove Denali filter");
  const badgeGroup = page.locator("[data-slot=removable-badges]");
  await button(page, "Remove Acadia").waitFor();
  await button(page, "Remove").waitFor();
  await defaultDismiss.focus();
  await defaultDismiss.press("Enter");
  await defaultDismiss.waitFor({ state: "hidden" });
  await focused(customDismiss);
  assert.equal(
    await badgeGroup.getAttribute("data-parent-clicked"),
    null,
    "badge dismissal does not trigger an ancestor click action"
  );
  console.log(
    "Badge: default/custom/blank/rich remove names, keyboard dismissal, event isolation and focus handoff."
  );

  await go("overlays");
  const alertTrigger = button(page, "Remove agent");
  const alert = page.getByRole("alertdialog", { name: "Remove Bartram?" });
  await alertTrigger.click();
  await focused(alert.getByRole("button", { name: "Keep Bartram" }));
  await page.mouse.click(5, 5);
  await alert.waitFor();
  await alert.getByRole("button", { name: "Keep Bartram" }).click();
  await alert.waitFor({ state: "hidden" });
  await focused(alertTrigger);
  await alertTrigger.click();
  await alert.getByRole("button", { name: "Remove", exact: true }).click();
  await alert.waitFor({ state: "hidden" });
  await focused(alertTrigger);

  const panelTrigger = button(page, "Delivery details");
  const panel = page.getByRole("dialog", { name: "Failed delivery" });
  await panelTrigger.click();
  const actions = panel.getByRole("button", { name: "Delivery actions" });
  await actions.click();
  await menuItem(page, "Retry delivery").press("Escape");
  await menuItem(page, "Retry delivery").waitFor({ state: "hidden" });
  await focused(actions);
  await actions.click();
  await menuItem(page, "Retry delivery").click();
  await page.getByText("Retry queued").waitFor();
  await panel.waitFor();
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden" });
  await focused(panelTrigger);
  await panelTrigger.click();
  await page.getByRole("heading", { name: "Overlays and toasts" }).click();
  await panel.waitFor({ state: "hidden" });

  const link = page.getByRole("link", { name: "@mardy", exact: true });
  const card = page.locator('[data-slot="hover-card-content"]');
  await link.hover();
  await card.waitFor();
  await page.mouse.move(5, 5);
  await card.waitFor({ state: "hidden" });
  await panelTrigger.press("Tab");
  await focused(link);
  await card.waitFor();
  await page.keyboard.press("Escape");
  await card.waitFor({ state: "hidden" });

  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Command Palette" });
  const search = palette.getByPlaceholder("Search or jump to…");
  await focused(search);
  await palette.getByText("Go to", { exact: true }).waitFor();
  await palette.getByText("Actions", { exact: true }).waitFor();
  await search.fill("age");
  await palette.getByRole("option", { name: /Mute an agent/u }).waitFor();
  await palette.getByRole("option").first().getByText("Agents").waitFor();
  await search.fill("no-such-command");
  await palette.getByText("Nothing matches.").waitFor();
  await page.keyboard.press("Escape");
  await palette.waitFor({ state: "hidden" });
  console.log(
    "Alert Dialog, Popover with nested Menu and SDK Toast, Hover Card, and Command keyboard/filter flows."
  );

  const handset = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  handset.setDefaultTimeout(5000);
  handset.setDefaultNavigationTimeout(30_000);
  await handset.goto(`${base}/components/overlays`, {
    waitUntil: "load",
  });
  await waitHydrated(handset);
  const openSheet = async (
    label: string,
    side: "right" | "left" | "bottom",
    dismiss: (sheet: Locator) => Promise<void>
  ) => {
    const trigger = button(handset, label);
    const sheet = handset.getByRole("dialog", { name: "Mardy" });
    await trigger.tap();
    await sheet.waitFor().catch((error: unknown) => {
      throw new Error(`Sheet did not open from ${label}`, { cause: error });
    });
    assert.equal(await sheet.getAttribute("data-side"), side);
    const { left, right, bottom, viewportWidth, viewportHeight } =
      await sheet.evaluate((element) => {
        const box = element.getBoundingClientRect();
        return {
          left: box.left,
          right: box.right,
          bottom: box.bottom,
          viewportWidth: innerWidth,
          viewportHeight: innerHeight,
        };
      });
    const edge =
      side === "right"
        ? right - viewportWidth
        : side === "left"
          ? left
          : bottom - viewportHeight;
    assert.ok(Math.abs(edge) < 1, `Sheet must touch the ${side} edge`);
    await focused(sheet);
    await dismiss(sheet);
    await sheet.waitFor({ state: "hidden" });
    await focused(trigger);
  };
  await openSheet("Agent detail", "right", () => handset.touchscreen.tap(5, 5));
  await openSheet("Nav overlay", "left", () =>
    handset.keyboard.press("Escape")
  );
  await openSheet("From the bottom", "bottom", (sheet) =>
    sheet.getByRole("button", { name: "Close", exact: true }).first().tap()
  );
  console.log(
    "Sheet: physical edges, touch targets, outside tap, Escape, focus return."
  );

  await go("breadcrumb");
  await button(page, /Show \d+ hidden breadcrumbs?/u)
    .first()
    .click();
  const hidden = page.getByRole("menu", { name: "Hidden breadcrumbs" });
  const crumb = hidden.getByRole("menuitem", { name: "Skillset", exact: true });
  await crumb.press("Enter");
  await page.waitForURL("**/surfaces/skillset");
  await go("data-table");
  await button(page, "Agent").click();
  await menuItem(page, "Ascending").press("Enter");
  await page
    .getByRole("row")
    .nth(1)
    .getByRole("cell", { name: "Bartram", exact: true })
    .waitFor();
  await button(page, "View").click();
  await page.getByRole("menuitemcheckbox", { name: "Attempts" }).click();
  await page.getByRole("columnheader").filter({ hasText: "Attempts" }).waitFor({
    state: "hidden",
  });
  console.log("Breadcrumb and Data Table use the same Menu contract.");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/surfaces/skillset`, { waitUntil: "load" });
  await waitHydrated(page);
  const dockedSidebar = page.getByRole("complementary", { name: "Sidebar" });
  const hideSidebar = dockedSidebar.getByRole("button", {
    name: "Hide sidebar",
    exact: true,
  });
  const railTrigger = button(page, "Show sidebar").and(
    page.locator("button:not([inert] *)")
  );
  const railPanel = page.locator("[data-sidebar-rail-panel]");
  await hideSidebar.click();
  await railTrigger.hover();
  await railPanel.waitFor();
  const railHeight = await railPanel.evaluate((element) =>
    Number.parseFloat(
      getComputedStyle(element).getPropertyValue("--anchor-height")
    )
  );
  assert.ok(
    railHeight > 100,
    "the rail is anchored by its column, not the button"
  );
  await page.keyboard.press("Escape");
  await railPanel.waitFor({ state: "hidden" });
  await assert.rejects(
    railPanel.waitFor({ state: "visible", timeout: 500 }),
    { name: "TimeoutError" },
    "the stationary pointer must not reopen the rail after Escape"
  );
  await page.mouse.move(1000, 300);
  await railTrigger.hover();
  await railPanel.waitFor();
  await page.keyboard.press("Escape");
  await railPanel.waitFor({ state: "hidden" });
  await railTrigger.press("Enter");
  await railPanel.waitFor();
  await page.mouse.click(1000, 300);
  await railPanel.waitFor({ state: "hidden" });
  await railTrigger.hover();
  await railPanel.getByRole("button", { name: "Dock sidebar" }).click();
  await railPanel.waitFor({ state: "hidden" });
  await hideSidebar.waitFor();
  console.log(
    "App shell rail: full-height anchor, hover, Enter, Escape, outside press and Dock."
  );
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
  await showcase.close();
}
