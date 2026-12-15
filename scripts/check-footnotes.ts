import { strict as assert } from "node:assert";

import type { Page } from "playwright-core";

import { waitHydrated } from "./wait-hydrated";

/** Check the public-visibility disclosure in the rendered settings example. */
export async function checkFootnotes(page: Page, url: string) {
  await page.goto(`${url}/examples/settings`, { waitUntil: "load" });
  // The SDK removes unused description IDs after hydration.
  await waitHydrated(page);
  const name = page.getByRole("textbox", { name: "Display name", exact: true });
  const describedBy = await name.getAttribute("aria-describedby");
  const ids = describedBy?.split(/\s+/u) ?? [];
  const text = "Your profile name appears on public trip reports.";
  assert.ok(
    ids.length > 0,
    "Display name references its visibility disclosure"
  );
  await Promise.all(
    ids.map(async (id) => {
      assert.equal(
        await page.locator(`[id="${id}"]`).count(),
        1,
        "description id is unique"
      );
    })
  );
  const session = await page.context().newCDPSession(page);
  try {
    const { nodes } = await session.send("Accessibility.getFullAXTree");
    const input = nodes.find(
      (node) =>
        node.role?.value === "textbox" && node.name?.value === "Display name"
    );
    assert.ok(
      input?.description?.value?.includes(text),
      "computed accessible description includes visibility disclosure"
    );
    await page.goto(`${url}/examples/checkout`, { waitUntil: "load" });
    await waitHydrated(page);
    const pay = page.getByRole("button", { name: /^Pay /u });
    const noteId = await pay.getAttribute("aria-describedby");
    assert.ok(noteId);
    assert.equal(await page.locator(`[id="${noteId}"]`).count(), 1);
    const checkout = await session.send("Accessibility.getFullAXTree");
    const payment = checkout.nodes.find(
      (node) =>
        node.role?.value === "button" &&
        String(node.name?.value).startsWith("Pay ")
    );
    assert.equal(
      payment?.description?.value,
      "Shipping and taxes are included in the total."
    );
  } finally {
    await session.detach();
  }
}
