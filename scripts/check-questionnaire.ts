import { strict as assert } from "node:assert";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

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
    response.setHeader(
      "Content-Type",
      mime[path.extname(file)] ?? "application/octet-stream"
    );
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});

async function walkthrough(
  page: Page,
  url: string,
  keyboard: boolean,
  note: string,
  agentFixture = false
) {
  await (agentFixture
    ? enableAgentFixture(page, url)
    : page.goto(`${url}/components/questionnaire`));
  const form = page.locator("[data-slot=questionnaire]").filter({
    has: page.getByRole("progressbar", { name: "Questionnaire progress" }),
  });
  const progress = form.getByRole("progressbar");
  const result = page.getByRole("status").filter({ hasText: "channel=" });
  const action = (name: string) =>
    form.getByRole("button", {
      name: agentFixture ? `Fixture ${name}` : name,
      exact: true,
    });
  const activate = (name: string) =>
    keyboard ? action(name).press("Enter") : action(name).click();
  const next = action("Next");
  const channel = (name: string) => form.getByRole("radio", { name });
  await progress.filter({ hasText: "Question 1 of 3" }).waitFor();
  await activate("Next");
  await form
    .getByRole("group", { name: /Where should Bartram/u })
    .and(form.locator('[aria-invalid="true"]'))
    .waitFor();
  assert.equal(
    await result.count(),
    0,
    "missing required answer cannot submit"
  );

  if (keyboard) {
    await channel("#outfitter").press("a");
    await channel("#outfitter").press("Enter");
  } else {
    await channel("#outfitter").check();
    await next.click();
  }
  await progress.filter({ hasText: "Question 2 of 3" }).waitFor();
  await activate("Skip");
  const input = form.getByRole("textbox", { name: "Optional note" });
  await input.waitFor();
  await activate("Previous");
  await activate("Previous");

  assert.equal(
    await channel("#outfitter").isChecked(),
    true,
    "revisiting keeps the selection"
  );
  if (keyboard) {
    await channel("#outfitter").press("b");
    await channel("#toolkit").press("Enter");
    await form.getByRole("checkbox", { name: /A review/u }).press("a");
    await form.getByRole("checkbox", { name: /A failed check/u }).press("b");
    await form
      .getByRole("checkbox", { name: /A failed check/u })
      .press("Enter");
  } else {
    await channel("#toolkit").check();
    await next.click();
    await form.getByRole("checkbox", { name: /A review/u }).check();
    await form.getByRole("checkbox", { name: /A failed check/u }).check();
    await next.click();
  }
  if (note) {
    await input.fill(note);
  }
  await activate("Save");
  await result.waitFor();
  return result.textContent();
}

async function enableAgentFixture(page: Page, url: string) {
  await page.goto(`${url}/fixtures/questionnaire-agent`);
  const run = page.getByRole("button", { name: "Run SDK agent walkthrough" });
  assert.equal(await run.count(), 0, "fixture is bridge-off by default");
  assert.equal(
    await page
      .getByRole("progressbar", { name: "Questionnaire progress" })
      .count(),
    0,
    "no draft can be entered before agent opt-in"
  );
  await page
    .getByRole("button", { name: "Enable SDK agent for this fixture" })
    .click();
  await run.waitFor();
  return run;
}

async function agentWalkthrough(page: Page, url: string) {
  const run = await enableAgentFixture(page, url);
  await page.getByRole("button", { name: "Try a restricted choice" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "SDK agent was refused the restricted choice." })
    .waitFor();
  assert.equal(
    await page.getByRole("radio", { name: "#signals" }).isChecked(),
    false
  );
  const result = page.getByRole("status").filter({ hasText: "channel=" });
  assert.equal(await result.count(), 0, "refused action did not submit");

  await run.click();
  await page
    .getByRole("status")
    .filter({ hasText: "SDK agent actions completed." })
    .waitFor();
  await result.waitFor();
  return result.textContent();
}

async function skippedFixtureChoices(page: Page, url: string) {
  await enableAgentFixture(page, url);
  const action = (label: string) =>
    page.getByRole("button", { name: `Fixture ${label}`, exact: true });
  await page.getByRole("radio", { name: "#toolkit" }).check();
  await action("Next").click();
  const review = page.getByRole("checkbox", { name: /A review/u });
  await review.check();
  await action("Skip").click();
  await action("Previous").click();
  assert.equal(
    await review.isChecked(),
    false,
    "Skip clears the old selection"
  );
  await page.getByRole("checkbox", { name: "A failed check" }).check();
  await action("Next").click();
  await action("Save").click();
  const result = page.getByRole("status").filter({ hasText: "channel=" });
  await result.waitFor();
  assert.equal(await result.textContent(), "channel=toolkit, events=ci-failed");
}

async function queueAnswers(page: Page, url: string) {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto(`${url}/start/registry`);
  const queue = page.locator("[data-slot=questionnaire-queue]");
  const first = queue.getByRole("button", { name: /Mardy.*Merge sequoia/u });
  const second = queue.getByRole("button", {
    name: /Yosemite lead.*held-out/u,
  });
  const third = queue.getByRole("button", { name: /Zion lead.*Which runner/u });
  const approve = queue.getByRole("radio", { name: /Approve/u });
  const hold = queue.getByRole("radio", { name: /Hold/u });

  await first.click();
  await first.press("a");
  assert.equal(
    await approve.isChecked(),
    false,
    "shortcut outside the form has no effect"
  );
  await approve.press("a");
  assert.equal(await approve.isChecked(), true);
  await third.click();
  const reply = queue.getByRole("textbox", { name: "Your reply" });
  await reply.fill("Use the smaller runner");
  await queue.getByRole("button", { name: "Send reply" }).click();
  await first.click();
  assert.equal(
    await approve.isChecked(),
    true,
    "revisiting keeps the committed choice"
  );
  await hold.check();
  await third.click();
  assert.equal(await reply.inputValue(), "Use the smaller runner");
  await first.click();
  assert.equal(
    await hold.isChecked(),
    true,
    "the revised choice replaces the original"
  );
  const open = queue.getByRole("button", { name: "Open", exact: true });
  const answered = queue.getByRole("button", { name: "Answered", exact: true });
  await second.waitFor();
  await open.press("ArrowRight");
  assert.equal(await open.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Space");
  assert.equal(await answered.getAttribute("aria-pressed"), "true");
  await first.waitFor();
  await third.waitFor();
  assert.equal(
    await second.count(),
    0,
    "unanswered questions are filtered out"
  );
  await open.click();
  await second.waitFor();
}

let url = process.argv.at(2);
if (!url) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  url = `http://127.0.0.1:${address.port}`;
}
try {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const blank = "channel=toolkit, events=pr-review, events=ci-failed";
    assert.equal(await walkthrough(page, url, true, ""), blank);
    assert.equal(await walkthrough(page, url, false, ""), blank);
    assert.equal(
      await walkthrough(page, url, false, "Keep this note"),
      `${blank}, note=Keep this note`
    );
    const keyboardFixturePayload = await walkthrough(page, url, true, "", true);
    assert.equal(keyboardFixturePayload, blank);
    assert.equal(await agentWalkthrough(page, url), keyboardFixturePayload);
    await skippedFixtureChoices(page, url);
    await queueAnswers(page, url);
    console.log(
      "Questionnaire: validation, optional notes, scoped queue answers, and keyboard/SDK agent parity passed"
    );
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
