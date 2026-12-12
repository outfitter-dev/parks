import { strict as assert } from "node:assert";
import process from "node:process";

import { chromium } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const showcase = await resolveShowcaseUrl(process.argv.at(2));
const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  await page.goto(`${showcase.url}/components/data-table`);
  await waitHydrated(page);

  const header = page.getByRole("checkbox", {
    name: "Select all rows on this page",
  });
  const rows = page.getByRole("checkbox", { name: "Select row" });
  const eligible = rows.and(page.locator(":not(:disabled)"));
  const excluded = rows.and(page.locator(":disabled"));

  assert.equal(await rows.count(), 10, "the first page has ten records");
  assert.ok(
    (await eligible.count()) > 0 && (await excluded.count()) > 0,
    "the first page mixes eligible and excluded records"
  );
  await header.press("Space");
  assert.equal(
    await header.isChecked(),
    true,
    "Space selects the eligible page"
  );
  const eligibleCheckboxes = await eligible.all();
  const excludedCheckboxes = await excluded.all();
  assert.deepEqual(
    await Promise.all(
      eligibleCheckboxes.map((checkbox) => checkbox.isChecked())
    ),
    Array.from({ length: await eligible.count() }, () => true)
  );
  assert.deepEqual(
    await Promise.all(
      excludedCheckboxes.map((checkbox) => checkbox.isChecked())
    ),
    Array.from({ length: await excluded.count() }, () => false)
  );

  await header.press("Space");
  assert.equal(await header.isChecked(), false);
  const firstEligible = eligible.first();
  await firstEligible.press("Space");
  assert.equal(await firstEligible.isChecked(), true);

  const filter = page.getByRole("textbox", { name: "Filter agents…" });
  await filter.fill("Carson");
  await rows.first().waitFor();
  assert.equal(await rows.count(), 1, "Carson is the only matching record");
  assert.equal(await rows.first().isDisabled(), true);
  assert.equal(await rows.first().isChecked(), false);
  assert.equal(await header.isDisabled(), true);
  assert.equal(await header.isChecked(), false);

  await filter.fill("No matching agent");
  await page.getByText("No deliveries match.").waitFor();
  assert.equal(await rows.count(), 0);
  assert.equal(await header.isDisabled(), true);
  assert.equal(await header.isChecked(), false);

  console.log(
    "Data Table: eligibility, keyboard page selection, all-excluded and empty pages passed."
  );
} finally {
  await browser.close();
  await showcase.close();
}
