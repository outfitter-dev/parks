import { strict as assert } from "node:assert";

import type { Page } from "playwright-core";

export async function checkBlendLab(page: Page) {
  const lab = page.locator('[data-inspector-panel="blend-lab"]');
  const pick = (label: string) => lab.getByText(label, { exact: true }).click();
  const normal = lab.locator('[data-blend-result="normal"]');
  const opacity = lab.getByRole("slider");
  const adjust = lab.getByRole("switch");
  const sample = normal.locator('[data-lab-sample="Rest"] span').first();

  await normal.getByText("Meets target").waitFor();
  const modes = lab.getByRole("group", { name: "Blend modes" });
  const first = modes.getByText("normal", { exact: true });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(
    await modes
      .getByText("screen", { exact: true })
      .evaluate((el) => el.matches(":focus"))
  );
  assert.equal(await lab.locator("[data-blend-result]").count(), 3);
  await page.keyboard.press("Space");
  await lab
    .locator('[data-blend-result="screen"]')
    .waitFor({ state: "detached" });
  await page.keyboard.press("Space");
  await lab.locator('[data-blend-result="screen"]').waitFor();
  const adjusted = (await normal.textContent()) ?? "";
  assert.match(adjusted, /% toward black/u);
  await adjust.click();
  await normal.getByText("Below target").waitFor();
  assert.match((await normal.textContent()) ?? "", /ΔE OK 0\.000/u);
  await adjust.click();
  await pick("soft light");
  await pick("overlay");
  await pick("luminosity");
  await opacity.fill("0");
  await lab.getByText("No match").nth(5).waitFor();
  assert.equal(await lab.getByText("1.00:1", { exact: true }).count(), 12);

  await opacity.fill("100");
  await pick("Pure");
  await pick("7:1");
  await normal.getByText("#ffffff", { exact: true }).first().waitFor();
  await page.waitForFunction(() => {
    const ratios = document.querySelectorAll(
      '[data-blend-result="normal"] strong'
    );
    return (
      ratios.length === 2 &&
      [...ratios].every((el) => Number(el.textContent?.split(":")[0]) >= 7)
    );
  });
  await pick("Dark");
  await normal.getByText("#000000", { exact: true }).first().waitFor();
  await pick("Auto");
  await pick("Custom");
  await lab.locator('input[type="color"]').fill("#bedfff");
  await normal.getByText("#bedfff", { exact: true }).first().waitFor();
  await lab.getByRole("combobox").click();
  await page.getByRole("option", { name: "violet", exact: true }).click();
  await opacity.fill("85");
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLElement>(
        '[data-blend-result="normal"] [data-lab-sample] span'
      )?.style.opacity === "0.85"
  );
  const before = (await normal.textContent()) ?? "";
  assert.equal(
    await lab
      .locator('[data-blend-result="screen"] [data-lab-sample] span')
      .first()
      .evaluate((el) => getComputedStyle(el).mixBlendMode),
    "screen"
  );
  await pick("Resolved");
  assert.equal(
    await sample.evaluate((el) => getComputedStyle(el).opacity),
    "1"
  );
  assert.equal((await normal.textContent()) ?? "", before);
  await pick("Live");
  assert.equal(
    await sample.evaluate((el) => getComputedStyle(el).opacity),
    "0.85"
  );
  console.log(
    "Blend lab: all six modes, fill adjustment, impossible targets, ink, opacity and rendering passed."
  );
}
