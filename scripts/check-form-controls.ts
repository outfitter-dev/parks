import { strict as assert } from "node:assert";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Locator, Page } from "playwright-core";

import { waitHydrated } from "./wait-hydrated";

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

async function assertFocus(control: Locator, message?: string) {
  assert.equal(
    await control.evaluate((element) => element === document.activeElement),
    true,
    message ?? "control has focus"
  );
}

function description(control: Locator) {
  return control.evaluate((element) =>
    (element.getAttribute("aria-describedby") ?? "")
      .split(/\s+/u)
      .map(
        (id) => id && document.querySelector(`#${CSS.escape(id)}`)?.textContent
      )
      .join(" ")
  );
}

async function notes(page: Page) {
  const form = page.getByRole("form", { name: "Trail notes" });
  const trail = form.getByRole("textbox", { name: "Trail name" });
  const note = form.getByRole("textbox", { name: "Trail note" });
  const code = form.getByRole("textbox", { name: "Guide code" });
  const archive = form.getByRole("textbox", { name: "Archive tag" });
  const alerts = form.getByRole("switch", { name: "Trail alerts" });
  const guide = form.getByRole("switch", { name: "Guide alerts" });
  const archiveAlerts = form.getByRole("switch", { name: "Archive alerts" });
  const preview = form.getByRole("button", { name: "Preview", exact: true });
  const previewNote = form.getByRole("button", { name: "Preview note" });
  const saved = form.getByRole("status", { name: "Saved notes" });

  assert.equal(await trail.getAttribute("id"), "notes-trail");
  await page.waitForFunction(() => {
    const described = document.querySelectorAll(
      '[aria-label="Trail notes"] [aria-describedby]'
    );
    return (
      described.length > 0 &&
      [...described].every((element) =>
        (element.getAttribute("aria-describedby") ?? "")
          .split(/\s+/u)
          .filter(Boolean)
          .every((id) => document.querySelector(`#${CSS.escape(id)}`) !== null)
      )
    );
  });
  assert.equal(await description(trail), "Use the name from the map.");
  assert.equal(await description(note), "Line breaks are kept.");
  assert.equal(await description(code), "This code is expired.");
  assert.equal(await code.getAttribute("aria-invalid"), "true");
  assert.ok(await archive.isDisabled(), "Field disables its native control");

  await form.getByText("Trail name", { exact: true }).click();
  await assertFocus(trail, "explicit ID labels the input");
  await trail.fill("Summit");
  await form.getByText("Trail note", { exact: true }).click();
  await assertFocus(note, "generated ID labels the textarea");
  await trail.focus();
  await form.getByText("Write a short update").click();
  await assertFocus(note, "passive addon focuses the textarea");
  await note.fill("Watch for ice.\nBring a map.");
  await previewNote.click();
  await assertFocus(previewNote, "addon action keeps its own focus");
  assert.equal(await preview.getAttribute("aria-pressed"), "true");
  await preview.press("Space");
  assert.equal(await preview.getAttribute("aria-pressed"), "false");

  await code.press("Backspace");
  assert.equal(await code.inputValue(), "ZION");
  assert.ok(await alerts.isChecked(), "switch starts checked");
  await form.getByText("Trail alerts", { exact: true }).click();
  await assertFocus(alerts, "the label focuses its SDK switch");
  await alerts.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await assertFocus(alerts, "keyboard navigation returns to the switch");
  const switchBorder = async () => {
    await alerts.evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map((animation) => animation.finished)
      );
    });
    return alerts.evaluate((element) => getComputedStyle(element).borderColor);
  };
  const focusedBorder = await switchBorder();
  assert.doesNotMatch(
    focusedBorder,
    /(?:rgba\(0, 0, 0, 0\)|oklab\(0 0 0 \/ 0\))/u,
    "the focused switch draws its focus border"
  );
  await alerts.evaluate((element) =>
    element.setAttribute("aria-invalid", "true")
  );
  const invalidBorder = await switchBorder();
  assert.notEqual(
    invalidBorder,
    focusedBorder,
    "the invalid switch replaces the focus border"
  );
  await alerts.evaluate((element) => element.removeAttribute("aria-invalid"));
  assert.equal(await alerts.isChecked(), false);
  await guide.press("Space");
  assert.ok(await guide.isChecked(), "read-only switch ignores interaction");
  assert.ok(await archiveAlerts.isDisabled());

  await form.getByRole("button", { name: "Save notes" }).click();
  assert.deepEqual(JSON.parse((await saved.textContent()) ?? ""), {
    trail: "Summit",
    note: "Watch for ice.\nBring a map.",
    code: "ZION",
    "guide-alerts": "on",
  });
  await form.getByRole("button", { name: "Reset notes" }).click();
  await alerts.and(form.locator('[aria-checked="true"]')).waitFor();
  assert.equal(await trail.inputValue(), "Meadow");
  assert.equal(await note.inputValue(), "Stay on the trail.");
  await form.getByRole("button", { name: "Save notes" }).click();
  assert.deepEqual(JSON.parse((await saved.textContent()) ?? ""), {
    trail: "Meadow",
    note: "Stay on the trail.",
    code: "ZION",
    alerts: "on",
    "guide-alerts": "on",
  });

  const frequency = form.getByRole("group", { name: "Note frequency" });
  const daily = frequency.getByRole("button", { name: "Daily" });
  const weekly = frequency.getByRole("button", { name: "Weekly" });
  const monthly = frequency.getByRole("button", { name: "Monthly" });
  await daily.press("ArrowRight");
  await assertFocus(weekly, "disabled SDK toggles remain discoverable");
  assert.ok(await weekly.isDisabled());
  await page.keyboard.press("Space");
  assert.equal(await weekly.getAttribute("aria-pressed"), "false");
  await page.keyboard.press("ArrowRight");
  await assertFocus(monthly);
  assert.equal(await daily.getAttribute("aria-pressed"), "true");
  assert.equal(await monthly.getAttribute("aria-pressed"), "false");
  await page.keyboard.press("Space");
  assert.equal(await daily.getAttribute("aria-pressed"), "false");
  assert.equal(await monthly.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Space");
  assert.equal(await monthly.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Home");
  await assertFocus(daily);

  const details = form.getByRole("group", { name: "Visible details" });
  const map = details.getByRole("button", { name: "Map" });
  const hours = details.getByRole("button", { name: "Hours" });
  await map.press("Space");
  await map.press("ArrowRight");
  await assertFocus(hours);
  await page.keyboard.press("Space");
  assert.equal(await map.getAttribute("aria-pressed"), "true");
  assert.equal(await hours.getAttribute("aria-pressed"), "true");
}

async function otp(page: Page) {
  const form = page.getByRole("form", { name: "Device verification" });
  const code = form.getByRole("textbox", { name: "Device code" });
  const slots = form.locator("[data-slot=otp-input-slot]");
  const slotText = async () => {
    const text = await slots.allTextContents();
    return text.join("");
  };
  const submitted = form.getByRole("status", { name: "Submitted code" });
  const verify = form.getByRole("button", { name: "Verify code" });
  const reset = form.getByRole("button", { name: "Reset code" });
  assert.equal(await form.locator("input").count(), 1);
  assert.equal(
    await description(code),
    "Enter the eight digits shown on the device."
  );
  assert.equal(await code.getAttribute("autocomplete"), "one-time-code");
  assert.equal(await code.getAttribute("inputmode"), "numeric");
  assert.equal(await code.getAttribute("maxlength"), "8");
  await verify.click();
  assert.equal(await submitted.textContent(), "", "empty code does not submit");
  await form.getByText("Device code", { exact: true }).click();
  await assertFocus(code);
  assert.equal(await slots.nth(0).getAttribute("data-active"), "");

  await page.evaluate(() => navigator.clipboard.writeText("0012-3456"));
  await code.press("ControlOrMeta+v");
  assert.equal(await code.inputValue(), "00123456");
  assert.equal(await slotText(), "00123456");
  await verify.click();
  const waitEmptySlots = () =>
    page.waitForFunction(() => {
      const els = document.querySelectorAll(
        '[aria-label="Device verification"] [data-slot=otp-input-slot]'
      );
      return els.length > 0 && [...els].every((el) => el.textContent === "");
    });
  assert.equal(await submitted.textContent(), "00123456");
  await reset.click();
  await waitEmptySlots();
  assert.equal(await code.inputValue(), "");
  assert.equal(await slotText(), "");

  // A platform OTP suggestion inserts a complete value through the native input.
  await code.evaluate((element) => {
    if (!(element instanceof HTMLInputElement)) {
      throw new TypeError("Device code must use a native input");
    }
    element.value = "00006789";
    element.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        data: "00006789",
        inputType: "insertReplacementText",
      })
    );
  });
  assert.equal(await slotText(), "00006789");
  await verify.click();
  assert.equal(await submitted.textContent(), "00006789");

  // WebKit/Safari AutoFill may set a formatted value and dispatch a plain input Event.
  await reset.click();
  await waitEmptySlots();
  assert.equal(await code.inputValue(), "");
  await code.evaluate((element) => {
    if (!(element instanceof HTMLInputElement)) {
      throw new TypeError("Device code must use a native input");
    }
    element.value = "0042-9010";
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.equal(await code.inputValue(), "00429010");
  assert.equal(await slotText(), "00429010");
  await verify.click();
  assert.equal(await submitted.textContent(), "00429010");
}

async function formExamples(page: Page) {
  const visit = page.getByRole("form", { name: "Park visit" });
  const map = visit.getByRole("checkbox", { name: "Include a map" });
  assert.equal(await map.getAttribute("aria-checked"), "mixed");
  await map.press("Space");
  assert.ok(await map.isChecked());
  await visit.getByRole("button", { name: "Reset visit" }).click();
  await map.and(visit.locator('[aria-checked="mixed"]')).waitFor();

  const search = page.getByRole("textbox", {
    name: "Search agents",
    exact: true,
  });
  const addon = page
    .locator("[data-slot=input-group]")
    .filter({ has: search })
    .locator("[data-slot=input-group-addon]")
    .first();
  await addon.click();
  await assertFocus(search, "passive addon focuses the input");
  await search.fill("Mardy");
  assert.equal(await search.inputValue(), "Mardy");
  assert.ok((await search.getAttribute("data-input-group-control")) !== null);

  const agent = page.getByRole("combobox", { name: "Agent", exact: true });
  await agent.fill("Mardy");
  await page.getByRole("option", { name: "Mardy", exact: true }).click();
  assert.equal(await agent.inputValue(), "Mardy");
}

async function commandPalette(page: Page, url: string) {
  await page.goto(`${url}/components/overlays`, { waitUntil: "load" });
  await waitHydrated(page);
  await page.getByRole("button", { name: "Open palette" }).click();
  const dialog = page.getByRole("dialog", { name: "Command Palette" });
  const search = dialog.getByPlaceholder("Search or jump to…");
  await search.evaluate((input) => input.blur());
  await dialog.locator("[data-slot=input-group-addon]").click();
  await assertFocus(search, "command magnifier focuses the search input");
  await page.keyboard.type("Routing");
  await dialog.getByRole("option", { name: "Routing", exact: true }).waitFor();
}

async function editSettings(page: Page, url: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto(`${url}/patterns/edit-settings`);
  await waitHydrated(page);
  const form = page.locator("main form");
  const draft = form.getByRole("textbox", { name: "Draft name" });
  const saved = form.locator("strong");
  const save = form.getByRole("button", { name: "Save", exact: true });
  const status = form.getByRole("status");
  const fail = form.getByRole("checkbox", { name: /Fail next save/u });
  const cancel = form.getByRole("button", { name: "Cancel", exact: true });
  const reset = form.getByRole("button", { name: "Reset", exact: true });
  const original = await draft.inputValue();
  const next = "Sequoia".repeat(12);

  assert.equal(await save.isDisabled(), true);
  await draft.fill("   ");
  assert.equal(await save.isDisabled(), true);
  await draft.fill(` ${original} `);
  assert.equal(await save.isDisabled(), true);
  await draft.fill("Yosemite");
  await save.focus();
  await save.press("Enter");
  await assertFocus(draft, "Save returns focus before it disables");
  assert.equal(await draft.isEditable(), false);
  assert.equal(await status.textContent(), "Saving…");
  await reset.focus();
  await page.clock.fastForward(1000);
  assert.equal(await saved.textContent(), "Yosemite");
  assert.equal(await status.textContent(), "Name saved.");
  await assertFocus(reset, "successful completion does not steal focus");

  await draft.fill(next);
  await fail.press("Space");
  await draft.press("Enter");
  await draft.press("Enter");
  await assertFocus(draft, "Enter keeps focus in the draft");
  assert.equal(await draft.isEditable(), false);
  assert.equal(await save.isDisabled(), true);
  await reset.focus();
  await page.clock.fastForward(1000);
  assert.equal(
    await status.textContent(),
    "Save failed. Your draft is still here."
  );
  assert.equal(await draft.inputValue(), next);
  assert.equal(await saved.textContent(), "Yosemite");
  assert.equal(await fail.isChecked(), false);
  await assertFocus(reset, "failed completion does not steal focus");

  const retry = form.getByRole("button", { name: "Retry" });
  await retry.focus();
  await retry.press("Enter");
  await assertFocus(draft, "Retry returns focus before it disables");
  await reset.focus();
  await page.clock.fastForward(1000);
  assert.equal(await saved.textContent(), next);
  assert.equal(await status.textContent(), "Name saved.");
  await assertFocus(reset, "retry completion does not steal focus");
  assert.ok(
    await form.evaluate((element) => element.scrollWidth <= element.clientWidth)
  );

  await draft.fill("Denali");
  await cancel.focus();
  await cancel.press("Enter");
  await assertFocus(draft, "Cancel returns focus to the restored draft");
  assert.equal(await draft.inputValue(), next);
  assert.equal(await status.textContent(), "Draft discarded.");
  await draft.fill("Denali");
  await draft.press("Enter");
  await assertFocus(draft, "Enter keeps focus while saving");
  assert.equal(await status.textContent(), "Saving…");
  await reset.press("Enter");
  await assertFocus(draft);
  // Cross the original completion deadline to catch stale writes after Reset.
  await page.clock.fastForward(1500);
  assert.equal(await saved.textContent(), original);
  assert.equal(await draft.inputValue(), original);
  assert.equal(await status.textContent(), "Example reset.");
}

async function answerQuestion(page: Page, url: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}/patterns/answer-question`);
  await waitHydrated(page);
  const question = page.locator("main form").getByRole("group", {
    name: "Where should the field study begin?",
    exact: true,
  });
  const recorded = page.getByText(/Recorded answer:/u).locator("strong");
  const acadia = question.getByRole("radio", { name: /Acadia/u });
  const glacier = question.getByRole("radio", { name: /Glacier/u });

  assert.equal(await recorded.textContent(), "None yet");
  await glacier.click();
  assert.equal(await glacier.isChecked(), true);
  assert.equal(await recorded.textContent(), "Glacier");
  const choice = question.locator(
    '[data-slot="questionnaire-choice"][data-checked]'
  );
  const preview = async (name: string) => {
    await page
      .locator("main")
      .getByRole("button", { name, exact: true })
      .click();
    return choice.evaluate(async (row) => {
      await Promise.all(
        row.getAnimations({ subtree: true }).map((a) => a.finished)
      );
      const shortcut = row.querySelector(
        '[data-slot="questionnaire-choice-shortcut"]'
      );
      if (!shortcut) {
        throw new Error("Missing choice shortcut");
      }
      return [
        getComputedStyle(row).backgroundColor,
        getComputedStyle(shortcut).backgroundColor,
        getComputedStyle(shortcut).color,
      ];
    });
  };
  const sample = () =>
    question.evaluate((node) => {
      const styles = getComputedStyle(node);
      return [
        styles.getPropertyValue("--text-sm"),
        styles.getPropertyValue("--radius"),
        styles.getPropertyValue("--ring"),
      ];
    });
  const original = await sample();
  const pageInk = await recorded.evaluate(
    (node) => getComputedStyle(node).color
  );
  const [tint, marker, ink] = await preview("Host");
  assert.equal(marker, "rgb(26, 28, 31)");
  assert.equal(ink, "rgb(255, 255, 255)");
  assert.deepEqual(await preview("Host blue"), [
    "rgb(229, 242, 255)",
    "rgb(1, 105, 204)",
    "rgb(255, 255, 255)",
  ]);
  const [small, radius, ring] = await sample();
  assert.equal(small, "13px");
  assert.equal(radius, "10px");
  assert.match(ring, /#0169cc/u);
  assert.equal(
    await recorded.evaluate((node) => getComputedStyle(node).color),
    pageInk
  );
  assert.equal(await glacier.isChecked(), true);
  const [defaultTint] = await preview("Parks");
  assert.notEqual(defaultTint, tint);
  assert.deepEqual(await sample(), original);
  assert.equal(await glacier.isChecked(), true);
  await glacier.press("ArrowUp");
  assert.equal(await acadia.isChecked(), true);
  assert.equal(await recorded.textContent(), "Acadia");
  await page.getByRole("button", { name: "Tray", exact: true }).click();
  assert.equal(await acadia.isChecked(), true);
  assert.equal(await recorded.textContent(), "Acadia");
  assert.ok(
    await page
      .locator("main")
      .evaluate((element) => element.scrollWidth <= element.clientWidth)
  );
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  await reset.focus();
  await reset.press("Enter");
  await assertFocus(acadia);
  assert.equal(await recorded.textContent(), "None yet");
  assert.equal(await acadia.isChecked(), false);
  await page.keyboard.press("a");
  assert.equal(await acadia.isChecked(), true);
  await page.getByRole("button", { name: "Stacked", exact: true }).click();
  assert.equal(await recorded.textContent(), "Acadia");
  await reset.focus();
  await reset.press("Enter");
  await assertFocus(acadia);
  assert.equal(await recorded.textContent(), "None yet");
  assert.equal(await acadia.isChecked(), false);
  await page.keyboard.press("b");
  assert.equal(await glacier.isChecked(), true);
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
    const context = await browser.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    page.setDefaultTimeout(5000);
    await page.goto(`${url}/components/forms`, { waitUntil: "load" });
    await waitHydrated(page);
    await notes(page);
    await otp(page);
    await formExamples(page);
    await commandPalette(page, url);
    await editSettings(page, url);
    await answerQuestion(page, url);
    assert.deepEqual(errors, []);
    console.log(
      "Form controls: native values and reset, addon focus, switch and toggle keyboard behavior, OTP paste, simulated replacement and immediate answers passed"
    );
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
