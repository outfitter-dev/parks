import assert from "node:assert/strict";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

async function checkMessage(page: Page, baseUrl: URL) {
  await page.goto(new URL("/examples/chat", baseUrl).href);
  const user = page.locator('[data-slot="message"][data-from="you"]');
  const agent = page.locator('[data-slot="message"][data-from="agent"]');
  const bubble = user.locator('[data-slot="message-bubble"]');
  assert.match(await user.ariaSnapshot(), /You said:.*three days in Zion/su);
  assert.match(await agent.ariaSnapshot(), /Cairn said:.*Day 1: Watchman/su);
  assert.equal(await agent.locator('[data-slot="message-bubble"]').count(), 0);

  const messageBox = await user.boundingBox();
  const bubbleBox = await bubble.boundingBox();
  assert.ok(messageBox && bubbleBox, "user message and bubble are visible");
  assert.ok(bubbleBox.width <= messageBox.width * 0.81, "bubble is bounded");
  assert.ok(
    Math.abs(bubbleBox.x + bubbleBox.width - messageBox.x - messageBox.width) <
      1,
    "bubble aligns to the end of the message"
  );
  assert.ok(
    await agent
      .getByRole("heading", { name: "Day 1: Watchman and the river" })
      .isVisible()
  );
  console.log(
    "Message: speaker text, end-aligned user bubble, unboxed rich agent output"
  );
}

async function checkParticipants(page: Page, baseUrl: URL) {
  await page.goto(new URL("/components/trace", baseUrl).href);
  await waitHydrated(page);
  const draft = page.getByRole("textbox", { name: "Reply to participants" });
  await draft.waitFor();
  await page.getByRole("button", { name: "Mention John Muir" }).click();
  assert.equal(await draft.inputValue(), "@John Muir ");
  assert.ok(await draft.evaluate((el) => el === document.activeElement));
  assert.deepEqual(
    await draft.evaluate((el) =>
      el instanceof HTMLTextAreaElement
        ? [el.selectionStart, el.selectionEnd]
        : null
    ),
    [11, 11]
  );
  await page.keyboard.press("Control+Enter");
  assert.equal(await page.locator("[data-from=participant]").count(), 2);
  await draft.fill("Meet at Yosemite");
  await draft.press("Enter");
  await page.keyboard.type("Bring a map.");
  assert.equal(await draft.inputValue(), "Meet at Yosemite\nBring a map.");
  await draft.dispatchEvent("keydown", {
    key: "Enter",
    ctrlKey: true,
    isComposing: true,
  });
  assert.equal(await page.locator("[data-from=participant]").count(), 2);
  await draft.press("Control+Enter");
  await page.getByText("Reply sent.", { exact: true }).waitFor();
  const reply = page.locator('[data-slot="message-content"]').last();
  assert.equal(await reply.textContent(), "Meet at Yosemite\nBring a map.");
  assert.equal(
    await reply.evaluate((el) => getComputedStyle(el).whiteSpace),
    "pre-wrap"
  );
  assert.equal(await draft.inputValue(), "");
  assert.equal(await page.locator("[data-from=participant]").count(), 3);
  await page.getByRole("button", { name: "Helpful", exact: true }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "Helpful · 1" })
      .getAttribute("aria-pressed"),
    "true"
  );
  await draft.fill("A second reply");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  assert.ok(await draft.evaluate((el) => el === document.activeElement));
  assert.equal(await page.locator("[data-from=participant]").count(), 4);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  );
}

async function checkLongParticipantMessages(page: Page, baseUrl: URL) {
  const originalViewport = page.viewportSize();
  const token = `https://example.org/${"yosemite".repeat(30)}`;
  const checkWidth = async (width: number) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(new URL("/components/trace", baseUrl).href);
    await waitHydrated(page);
    const draft = page.getByRole("textbox", { name: "Reply to participants" });
    await draft.fill(`${token}\nSecond line`);
    await draft.press("Control+Enter");
    const content = page.locator('[data-slot="message-content"]').last();
    assert.equal(await content.textContent(), `${token}\nSecond line`);
    assert.equal(
      await content.evaluate((el) => getComputedStyle(el).whiteSpace),
      "pre-wrap"
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      ),
      `long participant content fits at ${width}px`
    );
    const row = page.locator('[data-from="participant"]').first();
    await row.getByText("John Muir", { exact: true }).evaluate((el, text) => {
      el.textContent = text;
    }, token);
    await row.locator("time").evaluate((el, text) => {
      el.textContent = text;
    }, token);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      ),
      `long author and metadata fit at ${width}px`
    );
    assert.ok(
      await row.evaluate((el) => el.scrollWidth <= el.clientWidth),
      "participant row contains its text"
    );
  };
  await checkWidth(320);
  await checkWidth(1280);
  if (originalViewport) {
    await page.setViewportSize(originalViewport);
  }
}

async function checkCodeRef(page: Page, baseUrl: URL) {
  await page.goto(new URL("/components/feedback", baseUrl).href);
  const refs = page.locator('[data-slot="code-ref"]');
  const cases: [string, string | null][] = [
    ["sequoia#47", "open"],
    ["acadia#18", "draft"],
    ["zion#52", "merged"],
    ["denali#88", "closed"],
    ["denali#91", "failing"],
    ["claude/project-thread", null],
    ["8203cae", null],
  ];
  await Promise.all(
    cases.map(async ([ref, state]) => {
      const codeRef = refs.filter({ hasText: ref }).last();
      assert.ok(await codeRef.isVisible(), `${ref} remains visible`);
      const snapshot = await codeRef.ariaSnapshot();
      assert.ok(snapshot.includes(ref), snapshot);
      if (state) {
        assert.ok(snapshot.includes(`(${state})`), snapshot);
      }
      assert.equal(await codeRef.locator('svg[aria-hidden="true"]').count(), 1);
    })
  );
  console.log(
    "Code Ref: five accessible states, compact labels, decorative Solar glyphs"
  );
}

async function checkTrace(page: Page, baseUrl: URL) {
  await page.goto(new URL("/components/trace", baseUrl).href);
  const step = page.locator('[data-slot="trace-step"]').filter({
    hasText: "Adding the deprecation header",
  });
  const trigger = step.getByRole("button", {
    name: "Adding the deprecation header",
    exact: true,
  });
  const status = step.getByRole("status");
  const liveRegion = await status.elementHandle();
  const chevron = await trigger.locator(":scope > svg").elementHandle();
  const waitForRotation = async (rotation: string) => {
    await page.waitForFunction(
      ({ icon, expected }) => getComputedStyle(icon).rotate === expected,
      { icon: chevron, expected: rotation }
    );
  };
  assert.equal(await status.count(), 1);
  assert.equal(await status.getAttribute("aria-atomic"), "true");
  assert.equal(
    await status.textContent(),
    "Adding the deprecation header: Running"
  );
  await waitForRotation("none");

  await trigger.press("Enter");
  await step.getByText("Waiting for the route update.").waitFor();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  await waitForRotation("90deg");

  await page.getByRole("button", { name: "Finish trace update" }).click();
  await step
    .getByText("Added the deprecation header to the old route.")
    .waitFor();
  const updatedTrigger = step.getByRole("button", {
    name: "Adding the deprecation header 1 route updated",
    exact: true,
  });
  assert.equal(await updatedTrigger.getAttribute("aria-expanded"), "true");
  await waitForRotation("90deg");
  assert.equal(await status.count(), 1);
  assert.ok(
    await status.evaluate((node, initial) => node === initial, liveRegion)
  );
  assert.equal(
    await status.textContent(),
    "Adding the deprecation header: Completed"
  );
  await updatedTrigger.press("Space");
  await step
    .getByText("Added the deprecation header to the old route.")
    .waitFor({ state: "hidden" });
  assert.equal(await updatedTrigger.getAttribute("aria-expanded"), "false");
  await waitForRotation("none");
  assert.equal(
    await updatedTrigger.evaluate(
      (button) => button === document.activeElement
    ),
    true
  );
  await page.getByRole("button", { name: "Reset trace update" }).click();
  await trigger.and(step.locator('[aria-expanded="false"]')).waitFor();
  assert.equal(
    await status.textContent(),
    "Adding the deprecation header: Running"
  );
  assert.equal(
    await step.getByText("Waiting for the route update.").isVisible(),
    false
  );
  console.log(
    "Trace: keyboard disclosure and chevron stay open through an update; one live status"
  );
}

async function checkAttachmentRetry(page: Page, baseUrl: URL) {
  await page.goto(new URL("/components/attachment", baseUrl).href);
  const retry = page.getByRole("button", { name: "Retry trace.har" });
  const status = page.getByRole("status");
  await retry.press("Enter");
  await status.filter({ hasText: "Retrying trace.har" }).waitFor();
  assert.ok(await retry.isDisabled());
  await status.filter({ hasText: "Uploaded trace.har" }).waitFor();
  await page.getByText("Upload complete", { exact: true }).waitFor();
  assert.equal(await retry.count(), 0);
  assert.equal(
    await page.locator("[data-slot=attachment][aria-busy=true]").count(),
    0
  );
}

async function checkShell(page: Page, baseUrl: URL) {
  await page.goto(new URL("/examples/chat", baseUrl).href);
  const shell = page.locator("[data-shell]");
  const docked = shell.getByRole("complementary", { name: "Sidebar" });
  const dialog = shell.getByRole("dialog", { name: "Sidebar" });
  const show = shell
    .locator("header")
    .getByRole("button", { name: "Show sidebar", exact: true });
  const rail = shell
    .getByRole("button", { name: "Show sidebar", exact: true })
    .and(shell.locator('[aria-haspopup="dialog"]'));
  const hide = dialog.getByRole("button", {
    name: "Hide sidebar",
    exact: true,
  });
  const focused = shell.locator(":focus");

  await docked.getByRole("navigation", { name: "Cairn" }).waitFor();
  assert.equal(await dialog.count(), 0, "desktop sidebar is not modal");
  await docked
    .getByRole("button", { name: "Hide sidebar", exact: true })
    .click();
  const railPanel = page.locator("[data-sidebar-rail-panel]");
  const dock = railPanel.getByRole("button", { name: "Dock sidebar" });
  const outside = shell.getByRole("button", { name: "New chat" });

  await rail.hover();
  await railPanel.waitFor();
  const railHeight = await railPanel.evaluate((panel) =>
    Number(
      getComputedStyle(panel)
        .getPropertyValue("--anchor-height")
        .trim()
        .replace(/px$/u, "")
    )
  );
  const railBox = await rail.locator("..").boundingBox();
  assert.ok(railBox && railBox.height > 400);
  assert.ok(Math.abs(railHeight - railBox.height) <= 1);
  await page.keyboard.press("Escape");
  // The overlap exposes the trigger as the panel exits; keep the pointer still through that transition.
  await page.waitForTimeout(400);
  const hoverEscapeStayedClosed = !(await railPanel.isVisible());
  await outside.hover();
  await railPanel.waitFor({ state: "hidden" });

  await rail.press("Enter");
  await dock.focus();
  await page.keyboard.press("Escape");
  await railPanel.waitFor({ state: "hidden" });
  await rail.and(focused).waitFor();

  await rail.press("Enter");
  await railPanel.waitFor();
  await outside.click();
  await railPanel.waitFor({ state: "hidden" });

  await rail.press("Enter");
  await railPanel
    .getByRole("link", { name: "Compare water filters" })
    .press("Enter");
  await railPanel.waitFor({ state: "hidden" });

  await rail.press("Enter");
  await dock.click();
  await railPanel.waitFor({ state: "hidden" });
  await docked.getByRole("navigation", { name: "Cairn" }).waitFor();
  console.log(
    "App shell rail: full column anchor, hover/Enter, Escape focus return, outside/link/Dock dismissal"
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await show.waitFor();
  assert.equal(await show.getAttribute("aria-expanded"), "false");
  await show.press("Enter");
  await dialog.locator(":focus").waitFor();
  assert.equal(await dialog.getAttribute("aria-modal"), "true");
  assert.ok(await hide.evaluate((button) => button === document.activeElement));
  await page.keyboard.press("Shift+Tab");
  await dialog.locator(":focus").waitFor();
  assert.notEqual(await focused.getAttribute("aria-label"), "Hide sidebar");
  await page.keyboard.press("Tab");
  assert.ok(await hide.evaluate((button) => button === document.activeElement));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await show.and(focused).waitFor();

  await show.press("Enter");
  await dialog.waitFor();
  const backdrop = shell.locator('[data-variant="backdrop"]');
  const backdropBox = await backdrop.boundingBox();
  assert.ok(backdropBox);
  await backdrop.click({ position: { x: backdropBox.width - 12, y: 40 } });
  await dialog.waitFor({ state: "hidden" });
  await show.and(focused).waitFor();

  await show.press("Enter");
  await dialog.waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await docked.getByRole("navigation", { name: "Cairn" }).waitFor();
  assert.equal(await dialog.count(), 0, "resizing dismisses the modal mode");
  console.log(
    "App shell: desktop dock, phone focus trap, Escape/outside focus return, responsive dismissal"
  );
  return hoverEscapeStayedClosed;
}

async function checkCopy(page: Page, baseUrl: URL) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: baseUrl.origin,
  });
  const block = page.getByRole("figure").filter({ hasText: "elevation.ts" });
  const copy = block.getByRole("button", { name: "Copy", exact: true });
  await copy.press("Enter");
  await block.getByRole("button", { name: "Copied", exact: true }).waitFor();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(clipboard, /^const days = \[/u);
  assert.ok(clipboard.endsWith("// 4380 ft of climbing over 26.7 miles"));
  await copy.waitFor();
  console.log(
    "Code block: keyboard copy, real clipboard contents, feedback resets"
  );
}

const showcase = await resolveShowcaseUrl(process.argv[2]);
const baseUrl = new URL(showcase.url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  await checkMessage(page, baseUrl);
  await checkParticipants(page, baseUrl);
  await checkLongParticipantMessages(page, baseUrl);
  await checkCodeRef(page, baseUrl);
  await checkTrace(page, baseUrl);
  await checkAttachmentRetry(page, baseUrl);
  const hoverEscapeStayedClosed = await checkShell(page, baseUrl);
  await checkCopy(page, baseUrl);
  assert.ok(
    hoverEscapeStayedClosed,
    "Escape stays dismissed under a stationary pointer"
  );
} finally {
  await browser.close();
  await showcase.close();
}
