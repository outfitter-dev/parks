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

const baseUrl = new URL(process.argv[2] ?? "http://localhost:3100");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await checkMessage(page, baseUrl);
  await checkCodeRef(page, baseUrl);
} finally {
  await browser.close();
}
