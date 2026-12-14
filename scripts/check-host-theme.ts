import { strict as assert } from "node:assert";

import type { Locator, Page } from "playwright-core";

// Exercise the same mounted question across host updates and local restoration.
export async function checkHostTheme(
  page: Page,
  question: Locator,
  recorded: Locator,
  selected: Locator
) {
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
  const modes = await question.evaluate((node) => {
    const scope = node.closest<HTMLElement>(".light");
    if (!scope) {
      throw new Error("Missing host preview");
    }
    const pair = () => {
      const style = getComputedStyle(scope);
      return [style.backgroundColor, style.color];
    };
    const light = pair();
    scope.style.colorScheme = "dark";
    const dark = pair();
    scope.style.removeProperty("color-scheme");
    return [light, dark, pair()];
  });
  assert.deepEqual(modes, [
    ["rgb(255, 255, 255)", "rgb(26, 28, 31)"],
    ["rgb(23, 23, 23)", "rgb(250, 250, 250)"],
    ["rgb(255, 255, 255)", "rgb(26, 28, 31)"],
  ]);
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
  assert.equal(await selected.isChecked(), true);
  const [defaultTint] = await preview("Parks");
  assert.notEqual(defaultTint, tint);
  assert.deepEqual(await sample(), original);
  assert.equal(await selected.isChecked(), true);
}
