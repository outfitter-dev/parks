import assert from "node:assert/strict";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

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
  assert.equal(await status.count(), 1);
  assert.equal(
    await status.textContent(),
    "Adding the deprecation header: Running"
  );

  await trigger.press("Enter");
  await step.getByText("Waiting for the route update.").waitFor();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");

  await page.getByRole("button", { name: "Finish trace update" }).click();
  await step
    .getByText("Added the deprecation header to the old route.")
    .waitFor();
  const updatedTrigger = step.getByRole("button", {
    name: "Adding the deprecation header 1 route updated",
    exact: true,
  });
  assert.equal(await updatedTrigger.getAttribute("aria-expanded"), "true");
  assert.equal(await status.count(), 1);
  assert.equal(
    await status.textContent(),
    "Adding the deprecation header: Completed"
  );
  await updatedTrigger.press("Space");
  await step
    .getByText("Added the deprecation header to the old route.")
    .waitFor({ state: "hidden" });
  assert.equal(await updatedTrigger.getAttribute("aria-expanded"), "false");
  assert.equal(
    await updatedTrigger.evaluate(
      (button) => button === document.activeElement
    ),
    true
  );
  console.log(
    "Trace: keyboard disclosure stays open across running-to-completed output, one live status"
  );
}

const baseUrl = new URL(process.argv[2] ?? "http://localhost:3100");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await checkMessage(page, baseUrl);
  await checkCodeRef(page, baseUrl);
  await checkTrace(page, baseUrl);
} finally {
  await browser.close();
}
