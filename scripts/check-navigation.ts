import { strict as assert } from "node:assert";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

import { showcaseDiscovery } from "./check-showcase-discovery";
import { waitHydrated } from "./wait-hydrated";

// Run after bun run build, or pass the URL of an integrated preview.
const exportDir = path.join(import.meta.dirname, "../apps/showcase/out");
const mime: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
};
const server = createServer(async (request, response) => {
  const route = new URL(request.url ?? "/", "http://localhost").pathname;
  const file = path.join(
    exportDir,
    path.extname(route) ? route : `${route}.html`
  );
  try {
    const body = await readFile(file);
    response
      .setHeader(
        "Content-Type",
        mime[path.extname(file)] ?? "application/octet-stream"
      )
      .end(body);
  } catch {
    response.writeHead(404).end();
  }
});

// A static page can expose buttons before React has wired their handlers.
async function visit(page: Page, url: string) {
  await page.goto(url);
  await waitHydrated(page);
}

async function disclosure(page: Page, url: string) {
  await visit(page, `${url}/components/disclosure`);
  const trigger = page.getByRole("button", { name: "Older routing versions" });
  await trigger.press("Enter");
  await trigger.and(page.locator('[aria-expanded="true"]')).waitFor();
  const panelId = await trigger.getAttribute("aria-controls");
  assert.ok(panelId);
  await page.locator(`[id="${panelId}"]`).waitFor();
  await trigger.press("Space");
  await trigger.and(page.locator('[aria-expanded="false"]:focus')).waitFor();
  await page.locator(`[id="${panelId}"]`).waitFor({ state: "hidden" });

  const heading = page.getByRole("heading", {
    level: 3,
    name: "When does an agent wake?",
  });
  const first = heading.getByRole("button");
  const second = page.getByRole("button", { name: "What does dry run do?" });
  await first.press("ArrowDown");
  await second.and(page.locator(":focus")).waitFor();
  await second.press("Enter");
  await first.and(page.locator('[aria-expanded="true"]')).waitFor();
  await page.getByRole("region", { name: "What does dry run do?" }).waitFor();
  await second.press("Home");
  await first.and(page.locator(":focus")).waitFor();
  await first.press("ArrowUp");
  const last = page.getByRole("button", { name: "Why does admin expire?" });
  await last.and(page.locator(":focus")).waitFor();
  await last.press("ArrowDown");
  await first.and(page.locator(":focus")).waitFor();
  await first.press("End");
  await last.and(page.locator(":focus")).waitFor();
  console.log(
    "Disclosure: trigger/panel wiring, headings, roving focus and multiple open passed."
  );
}

async function tabs(page: Page, url: string) {
  await visit(page, `${url}/components/tabs`);
  const asks = page.getByRole("tab", { name: "Asks", exact: true });
  const inbox = page.getByRole("tab", { name: "Inbox", exact: true });
  await asks.press("ArrowRight");
  await inbox.and(page.locator(':focus[aria-selected="false"]')).waitFor();
  await page.getByRole("tabpanel", { name: "Asks" }).waitFor();
  await inbox.press("Space");
  await page.getByRole("tabpanel", { name: "Inbox" }).waitFor();
  await inbox.and(page.locator('[aria-selected="true"]')).waitFor();

  const routing = page.getByRole("tab", { name: "Routing", exact: true });
  await page
    .getByRole("tab", { name: "Overview", exact: true })
    .press("ArrowRight");
  await routing.and(page.locator(':focus[aria-selected="true"]')).waitFor();
  await page.getByRole("tabpanel", { name: "Routing" }).waitFor();
  await page
    .locator("html")
    .evaluate((element) => element.setAttribute("dir", "rtl"));
  await routing.press("ArrowLeft");
  await page
    .getByRole("tab", { name: "History", selected: true })
    .and(page.locator(":focus"))
    .waitFor();
  await page.getByRole("tabpanel", { name: "History" }).waitFor();
  console.log(
    "Tabs: manual and automatic activation, panel labels and RTL arrows passed."
  );
}

async function filterList(page: Page, url: string) {
  await visit(page, `${url}/patterns/filter-list`);
  const main = page.locator("main");
  const choice = (name: string) =>
    main.getByRole("button", { name, exact: true });
  const rows = main.getByRole("list", { name: "Trails" }).getByRole("listitem");
  const status = main.getByRole("status");
  const original = await rows.allTextContents();
  assert.equal(original.length, 3);
  assert.equal(await status.textContent(), "Showing 3 of 3 trails");
  await choice("Planned").click();
  assert.equal(await choice("Planned").getAttribute("aria-pressed"), "true");
  assert.equal(await rows.count(), 0);
  assert.equal(await status.textContent(), "Showing 0 of 3 trails");
  await main
    .getByRole("heading", { level: 3, name: "No planned trails" })
    .waitFor();
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(
    await main.evaluate((element) => element.scrollWidth <= element.clientWidth)
  );
  await choice("Show all").press("Enter");
  await choice("All").and(page.locator(":focus")).waitFor();
  assert.deepEqual(await rows.allTextContents(), original);
  assert.equal(await status.textContent(), "Showing 3 of 3 trails");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press("ArrowRight");
  await choice("Open").and(page.locator(":focus")).waitFor();
  assert.equal(await rows.count(), 3);
  await page.keyboard.press("Space");
  assert.deepEqual(
    await rows.allTextContents(),
    original.filter((row) => row.includes("Open"))
  );
  assert.equal(await status.textContent(), "Showing 2 of 3 trails");
  await choice("Closed").click();
  assert.deepEqual(
    await rows.allTextContents(),
    original.filter((row) => row.includes("Closed"))
  );
  assert.equal(await status.textContent(), "Showing 1 of 3 trails");
  console.log(
    "Filter a list: empty result, focus recovery and keyboard selection passed."
  );
}

async function pagination(page: Page, url: string) {
  await visit(page, `${url}/components/groups?page=1`);
  const navigation = page.getByRole("navigation", { name: "Audit log pages" });
  const previous = navigation.getByRole("link", {
    name: "Go to previous page",
  });
  await previous.and(page.locator('[aria-disabled="true"]')).waitFor();
  assert.equal(await previous.getAttribute("href"), null);
  const next = navigation.getByRole("link", { name: "Go to next page" });
  assert.equal(await next.getAttribute("href"), "?page=2#audit-log-pages");
  await next.press("Enter");
  await page.waitForURL("**/groups?page=2#*");
  await navigation
    .getByRole("link", { name: "Page 2" })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();

  const lastLink = navigation.getByRole("link", { name: "Page 12" });
  const tabPromise = page.context().waitForEvent("page");
  const openTabModifier = process.platform === "darwin" ? "Meta" : "Control";
  await lastLink.click({ modifiers: [openTabModifier] });
  const tab = await tabPromise;
  await tab.waitForURL("**/groups?page=12#*");
  await tab
    .getByRole("link", { name: "Go to next page" })
    .and(tab.locator('[aria-disabled="true"]'))
    .waitFor();
  await tab.close();
  assert.equal(new URL(page.url()).searchParams.get("page"), "2");
  await page.goBack();
  await navigation
    .getByRole("link", { name: "Page 1" })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();

  const group = page
    .getByRole("group")
    .filter({ has: page.getByRole("button", { name: "Week" }) });
  await group.getByRole("button", { name: "Day" }).focus();
  await page.keyboard.press("Tab");
  await group
    .getByRole("button", { name: "Week" })
    .and(page.locator(":focus"))
    .waitFor();
  console.log(
    "Pagination and groups: native URL, new tab, Back, boundaries and button focus passed."
  );
}

async function shell(page: Page, url: string) {
  await visit(page, `${url}/components/breadcrumb`);
  const crumbs = page
    .getByRole("navigation", { name: "Breadcrumb", exact: true })
    .first();
  assert.equal(
    await crumbs.getByRole("link", { name: "Skillset" }).getAttribute("href"),
    "/surfaces/skillset"
  );
  await crumbs
    .getByRole("link", { name: "Landing", exact: true })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();

  const nav = page.getByRole("navigation", { name: "Workbench" });
  await nav
    .getByRole("link", { name: "Breadcrumb" })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await nav.waitFor({ state: "hidden" });
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.press("Enter");
  const disclosureLink = nav.getByRole("link", {
    name: "Disclosure",
    exact: true,
  });
  assert.equal(
    await disclosureLink.getAttribute("href"),
    "/components/disclosure"
  );
  await disclosureLink.press("Enter");
  await page.waitForURL("**/components/disclosure");
  await nav.waitFor({ state: "hidden" });
  await menu.click();
  await nav
    .getByRole("link", { name: "Disclosure" })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();
  await page.goBack();
  await nav.waitFor({ state: "hidden" });

  await page.setViewportSize({ width: 1400, height: 844 });
  await visit(page, `${url}/start/registry`);
  const frame = page.locator("[data-shell]");
  const viewport = page.getByRole("group", { name: "Viewport width" });
  const phone = viewport.getByRole("button", { name: "phone", exact: true });
  const fill = viewport.getByRole("button", { name: "fill", exact: true });
  const sidebar = frame.locator('aside[aria-label="Sidebar"]');
  const sidebarToggle = frame.locator(
    'button[aria-label="Show sidebar"]:not([aria-haspopup])'
  );
  const resizeFrame = async (width: string, docked: boolean) => {
    await frame.evaluate((element, value) => {
      if (!(element instanceof HTMLElement)) {
        throw new TypeError("AppFrame is not an HTML element");
      }
      const container = element.parentElement;
      if (!container) {
        throw new Error("AppFrame has no viewport container");
      }
      container.style.maxWidth = value;
    }, width);
    await page.waitForFunction(
      ({ element, minimum }) =>
        element instanceof HTMLElement &&
        (minimum ? element.offsetWidth >= 896 : element.offsetWidth <= 390),
      { element: await frame.elementHandle(), minimum: docked }
    );
  };

  await phone.click();
  await page.waitForFunction(
    (element) => element instanceof HTMLElement && element.offsetWidth <= 390,
    await frame.elementHandle()
  );
  await sidebarToggle.press("Enter");
  await sidebar
    .and(page.locator('[role="dialog"][aria-modal="true"]'))
    .waitFor();
  await sidebar
    .getByRole("button", { name: "Hide sidebar" })
    .and(page.locator(":focus"))
    .waitFor();

  // Viewport controls live outside this frame-level modal. Using one must keep
  // its focus while the sidebar changes between overlaid and docked states.
  await fill.click();
  await page.waitForFunction(
    (element) => element instanceof HTMLElement && element.offsetWidth >= 896,
    await frame.elementHandle()
  );
  await fill.and(page.locator(":focus")).waitFor();
  assert.equal(await sidebar.getAttribute("role"), null);
  assert.equal(await sidebar.getAttribute("inert"), null);

  await phone.click();
  await page.waitForFunction(
    (element) => element instanceof HTMLElement && element.offsetWidth <= 390,
    await frame.elementHandle()
  );
  await phone.and(page.locator(":focus")).waitFor();
  assert.equal(await sidebar.getAttribute("inert"), "");

  await sidebarToggle.press("Enter");
  await sidebar.and(page.locator('[role="dialog"]')).waitFor();
  await sidebar.and(page.locator(":not([inert])")).waitFor();
  const inbox = sidebar.locator("a").filter({ hasText: "Inbox" });
  await inbox.focus();
  await resizeFrame("100%", true);
  await inbox.and(page.locator(":focus")).waitFor();
  assert.equal(await sidebar.getAttribute("role"), null);

  await sidebar.getByRole("button", { name: "Hide sidebar" }).focus();
  await resizeFrame("390px", false);
  await sidebarToggle.and(page.locator(":focus")).waitFor();
  assert.equal(await sidebar.getAttribute("inert"), "");

  await sidebarToggle.press("Enter");
  await inbox.press("Enter");
  await sidebar.and(page.locator(":not([role])")).waitFor();
  assert.equal(await sidebar.getAttribute("inert"), "");
  await sidebarToggle.and(page.locator(":focus")).waitFor();
  console.log(
    "Navigation: plain links, current items, responsive workbench and AppFrame focus continuity passed."
  );
}

async function themeWorkbench(page: Page, url: string) {
  const assertLauncher = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await visit(page, `${url}/index.html`);
    const trigger = page.getByRole("button", { name: "Theme" });
    await trigger.focus();
    const box = await trigger.boundingBox();
    assert.ok(box);
    assert.equal(Math.round(box.width), 40);
    assert.equal(Math.round(box.height), 40);
    const launcher = page.locator(
      '.dialkit-panel-inner[data-collapsed="true"]'
    );
    const launcherBox = await launcher.boundingBox();
    assert.ok(launcherBox);
    assert.equal(Math.round(launcherBox.width), 42);
    assert.equal(Math.round(launcherBox.height), 42);
    assert.equal(
      await trigger.evaluate(
        (element) => getComputedStyle(element).outlineWidth
      ),
      "2px"
    );
    await trigger.press("Enter");
    await trigger.and(page.locator('[aria-expanded="true"]')).waitFor();
    await trigger.press("Enter");
    await trigger.and(page.locator('[aria-expanded="false"]')).waitFor();
    await trigger.click();
    await trigger.and(page.locator('[aria-expanded="true"]')).waitFor();
    await trigger.click();
    await trigger.and(page.locator('[aria-expanded="false"]')).waitFor();
  };

  await assertLauncher(1000, 800);
  await assertLauncher(320, 568);

  const assertClearance = async (route: string) => {
    await visit(page, route === "/" ? `${url}/index.html` : `${url}${route}`);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const lastLink = page.locator("main a").last();
    const launcher = page.locator(
      '.dialkit-panel-inner[data-collapsed="true"]'
    );
    const [linkBox, launcherBox] = await Promise.all([
      lastLink.boundingBox(),
      launcher.boundingBox(),
    ]);
    assert.ok(linkBox && launcherBox);
    assert.ok(
      linkBox.y + linkBox.height <= launcherBox.y,
      `${route} final link clears the Theme launcher`
    );
  };
  await assertClearance("/");
  await assertClearance("/patterns/edit-settings");
  await assertClearance("/patterns/answer-question");
  await assertClearance("/patterns/filter-list");
  await assertClearance("/patterns/manage-collection");
  console.log(
    "Theme workbench: visible focus and pointer target, keyboard toggle and mobile link clearance passed."
  );
}

async function frameTargets(page: Page, url: string) {
  await visit(page, `${url}/components/card`);
  const main = page.locator("main");
  const link = main.getByRole("link", { name: "Trail filters" });
  const save = main.getByRole("button", { name: "Save filters" });
  const row = main.getByRole("button", { name: "Riverside trail" });
  const item = row.locator("xpath=ancestor::*[@data-slot='item'][1]");
  const remove = main.getByRole("button", { name: "Remove Weekend filter" });

  await link.focus();
  await page.keyboard.press("Tab");
  await save.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Tab");
  await row.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Tab");
  await remove.and(page.locator(":focus")).waitFor();
  const selected = await row.getAttribute("aria-pressed");
  await item.click({ position: { x: 80, y: 3 } });
  assert.equal(await row.getAttribute("aria-pressed"), selected);
  await remove.press("Enter");
  await row.and(page.locator(":focus")).waitFor();

  const cardTarget = main.getByRole("button", { name: "Board thread" });
  const card = cardTarget.locator("xpath=ancestor::*[@data-slot='card'][1]");
  await cardTarget.scrollIntoViewIfNeeded();
  const cardBox = await card.boundingBox();
  assert.ok(cardBox);
  await page.mouse.click(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height - 12
  );
  await cardTarget.and(page.locator('[aria-pressed="true"]')).waitFor();

  await visit(page, `${url}/examples/inbox`);
  const thread = page.locator("main [data-slot=item]").first();
  const threadTarget = thread.getByRole("button").first();
  await threadTarget.scrollIntoViewIfNeeded();
  const threadBox = await thread.boundingBox();
  assert.ok(threadBox);
  await page.mouse.click(
    threadBox.x + threadBox.width - 12,
    threadBox.y + threadBox.height / 2
  );
  await threadTarget.and(page.locator('[aria-pressed="true"]')).waitFor();
  console.log(
    "Frame targets: independent actions, focus restoration and stretched Card/Item hits passed."
  );
}

async function breadcrumbOverflow(page: Page, url: string) {
  await visit(page, `${url}/components/breadcrumb`);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  const narrow = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Narrow container" }) });
  const crumbs = narrow.getByRole("navigation", { name: "Breadcrumb" });
  const overflow = crumbs.getByRole("button", {
    name: /Show \d+ hidden breadcrumbs?/u,
  });
  const current = crumbs
    .getByRole("link", { name: "Landing", exact: true })
    .and(page.locator('[aria-current="page"]'));
  const root = crumbs.getByRole("link", { name: "Workbench", exact: true });
  const menu = page.getByRole("menu", { name: "Hidden breadcrumbs" });
  const resize = (pixels: number) =>
    crumbs.evaluate((element, width) => {
      element.style.maxWidth = `${width}px`;
    }, pixels);

  await resize(640);
  const visibleAncestor = crumbs.getByRole("link", {
    name: "Skillset",
    exact: true,
  });
  await visibleAncestor.waitFor();
  await overflow.waitFor({ state: "hidden" });

  await resize(130);
  await overflow.waitFor();
  await visibleAncestor.waitFor({ state: "hidden" });
  await current.waitFor();
  assert.equal(await root.getAttribute("href"), "/");

  await overflow.press("Enter");
  await menu.waitFor();
  const skillset = menu.getByRole("menuitem", {
    name: "Skillset",
    exact: true,
  });
  const source = menu.getByRole("menuitem", { name: "Source", exact: true });
  await skillset.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("ArrowDown");
  await source.and(page.locator(":focus")).waitFor();

  await resize(156);
  await source.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  await overflow.and(page.locator(":focus")).waitFor();

  const dev = menu.getByRole("menuitem", {
    name: "Outfitter Dev",
    exact: true,
  });
  const inlineDev = crumbs.getByRole("link", {
    name: "Outfitter Dev",
    exact: true,
  });
  await resize(130);
  await overflow.press("Enter");
  await skillset.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("End");
  await dev.and(page.locator(":focus")).waitFor();
  await resize(356);
  await inlineDev.and(page.locator(":focus")).waitFor();
  await overflow.waitFor();
  await menu.waitFor({ state: "hidden" });

  await resize(130);
  await overflow.press("Enter");
  await skillset.and(page.locator(":focus")).waitFor();
  await resize(640);
  await visibleAncestor.and(page.locator(":focus")).waitFor();
  await overflow.waitFor({ state: "hidden" });
  await menu.waitFor({ state: "hidden" });

  await resize(130);
  await overflow.focus();
  await resize(640);
  await visibleAncestor.and(page.locator(":focus")).waitFor();
  await overflow.waitFor({ state: "hidden" });

  await resize(130);
  await overflow.waitFor();
  const elsewhere = page.getByRole("heading", { name: "Narrow container" });
  await elsewhere.evaluate((element) => {
    element.setAttribute("tabindex", "-1");
  });
  await elsewhere.focus();
  await resize(640);
  await overflow.waitFor({ state: "hidden" });
  await elsewhere.and(page.locator(":focus")).waitFor();

  const withModifier = process.platform === "darwin" ? "Meta" : "Control";
  const destination = new URL("/surfaces/skillset", url).href;
  const assertNewTab = async (activate: () => Promise<void>) => {
    const originalUrl = page.url();
    const [tab] = await Promise.all([
      page.context().waitForEvent("page"),
      activate(),
    ]);
    await tab.waitForURL(destination);
    assert.equal(page.url(), originalUrl);
    await tab.close();
  };
  const assertModifiedEnter = async (
    activate: (key: string) => Promise<void>
  ) => {
    await assertNewTab(() => activate(`${withModifier}+Enter`));
    await assertNewTab(() => activate("Shift+Enter"));
    const originalUrl = page.url();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      activate("Alt+Enter"),
    ]);
    assert.equal(download.url(), destination);
    assert.equal(page.url(), originalUrl);
    await download.cancel();
  };
  await assertModifiedEnter((key) => visibleAncestor.press(key));
  await resize(130);
  await assertModifiedEnter(async (key) => {
    await menu.waitFor({ state: "hidden" });
    await overflow.press("Enter");
    await skillset.and(page.locator(":focus")).waitFor();
    await skillset.press(key);
  });
  await menu.waitFor({ state: "hidden" });

  await resize(130);
  await overflow.press("Enter");
  await skillset.and(page.locator(":focus")).waitFor();
  assert.equal(await skillset.getAttribute("href"), "/surfaces/skillset");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/surfaces/skillset");
  await page.goBack();
  await crumbs.waitFor();

  await resize(130);
  await overflow.click();
  await assertNewTab(() => skillset.click({ modifiers: [withModifier] }));
  await menu.waitFor({ state: "hidden" });
  await overflow.click();
  await menu.waitFor();
  await source.click();
  await page.waitForURL("**/surfaces/skillset");
  console.log(
    "Breadcrumb overflow: fit, focus restoration on unfold, no focus steal, Escape, native and overflow new-tab and download parity, Enter, pointer and Back passed."
  );
}

async function layout(page: Page, url: string) {
  await visit(page, `${url}/components/layout`);
  const separators = page.getByRole("separator");
  assert.equal(await separators.count(), 3);
  assert.equal(
    await separators.nth(1).getAttribute("aria-orientation"),
    "vertical"
  );
  const view = "[data-slot=scroll-area-viewport]";
  const viewport = page.locator(view);
  await viewport.hover();
  await page.mouse.wheel(0, 180);
  await page.waitForFunction(
    (selector) => (document.querySelector(selector)?.scrollTop ?? 0) > 20,
    view
  );

  await visit(page, `${url}/components/resizable`);
  const split = page.getByRole("separator").first();
  const panel = page.locator("[data-slot=resizable-panel]").first();
  const box = await split.boundingBox();
  assert.ok(box);
  const width = () =>
    panel.evaluate((element) => element.getBoundingClientRect().width);
  const initial = await width();
  await split.press("ArrowRight");
  assert.ok((await width()) > initial, "Arrow Right grows the panel");
  await split.scrollIntoViewIfNeeded();
  const handle = await split.boundingBox();
  assert.ok(handle);
  const center = handle.y + handle.height / 2;
  await page.mouse.move(handle.x, center);
  await page.mouse.down();
  await page.mouse.move(handle.x - 220, center, { steps: 6 });
  await page.mouse.up();
  const groupWidth = await page
    .locator("[data-slot=resizable-panel-group]")
    .first()
    .evaluate((element) => element.getBoundingClientRect().width);
  assert.ok((await width()) < initial, "Dragging the handle shrinks the panel");
  assert.ok(
    (await width()) >= groupWidth * 0.2 - 2,
    "The minimum panel size holds"
  );
  console.log(
    "Layout: separator semantics, wheel scrolling, resize keyboard/pointer and minimum size passed."
  );
}

async function touch(page: Page, url: string) {
  await visit(page, `${url}/components/layout`);
  const view = "[data-slot=scroll-area-viewport]";
  const viewport = page.locator(view);
  await viewport.scrollIntoViewIfNeeded();
  const box = await viewport.boundingBox();
  assert.ok(box);
  const cdp = await page.context().newCDPSession(page);
  const x = box.x + box.width / 2;
  const start = box.y + box.height * 0.8;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: start }],
  });
  for (let step = 1; step <= 8; step += 1) {
    // The next move must not run until the browser receives the previous one.
    // oxlint-disable-next-line no-await-in-loop
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: start - step * 14 }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForFunction(
    (selector) => (document.querySelector(selector)?.scrollTop ?? 0) > 20,
    view
  );
  console.log("Layout: touch swipe scrolled the native viewport.");
}

let [url] = process.argv.slice(2);
if (!url) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const bound = server.address();
  assert.ok(bound && typeof bound === "object");
  url = `http://127.0.0.1:${bound.port}`;
}
url = url.replace(/\/$/u, "");
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const page = await browser.newPage();
    page.context().setDefaultTimeout(7000);
    page.setDefaultTimeout(7000);
    await disclosure(page, url);
    await tabs(page, url);
    await filterList(page, url);
    await pagination(page, url);
    await layout(page, url);
    await frameTargets(page, url);
    await breadcrumbOverflow(page, url);
    await shell(page, url);
    await showcaseDiscovery(page, url);
    await themeWorkbench(page, url);
    const mobile = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    });
    mobile.setDefaultTimeout(7000);
    await touch(mobile, url);
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
