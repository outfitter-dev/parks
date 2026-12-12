/**
 * Checks every built showcase route at the narrowest supported viewport.
 * Individual specimens may scroll inside their own frame, but the document
 * itself must stay within the viewport.
 */
/* eslint-disable no-await-in-loop -- one page visits every static route in order */
import { strict as assert } from "node:assert";
import { readdirSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const exportDir =
  process.env.PARKS_EXPORT ??
  path.join(import.meta.dirname, "../apps/showcase/out");

function routes(dir: string, base = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const route = `${base}/${entry.name}`;
    if (entry.isDirectory()) {
      return entry.name.startsWith("_")
        ? []
        : routes(path.join(dir, entry.name), route);
    }
    if (!entry.name.endsWith(".html") || /^(?:404|_)/u.test(entry.name)) {
      return [];
    }
    return [route.replace(/(?:\/index)?\.html$/u, "") || "/"];
  });
}

const showcase = await resolveShowcaseUrl(process.argv.at(2), exportDir);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
const findings: string[] = [];

try {
  for (const route of routes(exportDir)) {
    await page.goto(`${showcase.url}${route}`);
    await waitHydrated(page);
    const widths = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }));
    if (widths.document > widths.viewport) {
      findings.push(
        `${route}: ${widths.document}px document in ${widths.viewport}px viewport`
      );
    }
  }

  await page.goto(`${showcase.url}/components/groups`);
  await waitHydrated(page);
  const pagination = page.locator("[data-slot=pagination]");
  const next = page.locator("[data-slot=pagination-next]");
  await pagination.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  const [paginationBox, nextBox] = await Promise.all([
    pagination.boundingBox(),
    next.boundingBox(),
  ]);
  assert.ok(paginationBox && nextBox, "pagination controls are visible");
  assert.ok(
    nextBox.x >= paginationBox.x &&
      nextBox.x + nextBox.width <= paginationBox.x + paginationBox.width + 0.5,
    "the final pagination control is reachable by local scrolling"
  );
} finally {
  await browser.close();
  await showcase.close();
}

assert.deepEqual(findings, [], findings.join("\n"));
console.log(
  `Showcase overflow: ${routes(exportDir).length} routes fit a 320px viewport.`
);
