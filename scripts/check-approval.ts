/* eslint-disable no-await-in-loop -- Browser interactions run in order. */
/** Exercises the approval example's confirmed decisions, failure and reset. */
import { strict as assert } from "node:assert";

import { chromium } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const showcase = await resolveShowcaseUrl(process.argv.at(2));
const browser = await chromium.launch();
try {
  for (const mode of ["light", "dark"]) {
    for (const width of [1280, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(`${showcase.url}/patterns/approve-request`);
      await waitHydrated(page);
      await page.locator("html").evaluate((element, value) => {
        element.classList.remove("light", "dark");
        element.classList.add(value);
        element.style.colorScheme = value;
      }, mode);
      const main = page.locator("main");
      const allow = main.getByRole("button", { name: "Allow", exact: true });
      const deny = main.getByRole("button", { name: "Deny", exact: true });
      const reset = main.getByRole("button", { name: "Reset", exact: true });
      const status = main.getByRole("status");
      await main
        .getByRole("checkbox", { name: "Fail next decision (demo only)" })
        .click();
      await allow.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(() =>
        document
          .querySelector('main [role="status"]')
          ?.textContent?.includes("Allowing")
      );
      assert.equal(await allow.getAttribute("aria-disabled"), "true");
      await deny.press("Enter");
      await main.getByRole("alert").waitFor();
      assert.equal(await status.textContent(), "");
      await main.getByRole("button", { name: "Retry Allow" }).click();
      assert.equal(
        await allow.evaluate((element) => element === document.activeElement),
        true
      );
      await page.waitForFunction(() =>
        document
          .querySelector('main [role="status"]')
          ?.textContent?.includes("Access allowed.")
      );
      await deny.press("Enter");
      assert.match((await status.textContent()) ?? "", /Access allowed/u);
      await reset.click();
      assert.equal(
        await allow.evaluate((element) => element === document.activeElement),
        true
      );
      await main
        .getByRole("checkbox", { name: "Fail next decision (demo only)" })
        .click();
      await deny.press("Enter");
      await main.getByRole("alert").waitFor();
      await main.getByRole("button", { name: "Retry Deny" }).click();
      assert.equal(
        await deny.evaluate((element) => element === document.activeElement),
        true
      );
      assert.match((await status.textContent()) ?? "", /Denying access/u);
      await allow.press("Enter");
      await page.waitForFunction(() =>
        document
          .querySelector('main [role="status"]')
          ?.textContent?.includes("Request denied.")
      );
      await reset.click();
      await allow.click();
      await reset.click();
      await page.waitForTimeout(1200);
      assert.equal(await status.textContent(), "");
      assert.equal(await allow.getAttribute("aria-disabled"), "false");
      assert.equal(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        ),
        true
      );
      await page.close();
      console.log(
        `Approval (${mode}, ${width}px): guarded decisions, failure/retry, keyboard focus, denial, reset and layout passed.`
      );
    }
  }
} finally {
  await browser.close();
  await showcase.close();
}
