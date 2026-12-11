/**
 * Audits corner geometry across the built showcase (docs/ui.md, "Corners").
 * Every Card, Popover, Dialog, Sheet and Item corner is checked against the
 * one concentric rule: the painted piece nearest a corner sits as far from
 * the top or bottom as from the side, and that distance plus its own corner
 * radius equals the container's radius, so both arcs share a centre. A pill
 * or circle counts its half-height as its radius, which is the corner rule's
 * inset = R − h/2. Overlays are opened through their triggers and checked
 * open.
 *
 * Reads the static export, so build the showcase first
 * (`bun run --cwd apps/showcase build`). Needs Chromium for playwright-core
 * (`bunx playwright-core install chromium-headless-shell`).
 *
 *   bun scripts/check-corners.ts            report findings, exit 0
 *   bun scripts/check-corners.ts --strict   exit 1 on any finding
 */
// Workers visit pages in parallel; each worker drives one page and its overlays in order.
/* eslint-disable no-await-in-loop */
import { existsSync, readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";
import type { Page } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const out =
  process.env.PARKS_EXPORT ??
  path.join(import.meta.dirname, "../apps/showcase/out");
const strict = process.argv.includes("--strict");
const urlArg = process.argv
  .slice(2)
  .find((argument) => !argument.startsWith("--"));
/** Distances may differ by this much, in px, before they count as drift. */
const tolerance = 1;

/** Containers whose corners the rule governs. */
const containers = [
  "[data-slot=card]",
  "[data-slot=popover-content]",
  "[data-slot=dialog-content]",
  "[data-slot=alert-dialog-content]",
  "[data-slot=sheet-content]",
  "[data-slot=item]",
  ".panel",
].join(", ");
const overlayTriggers = [
  "[data-slot=dialog-trigger]",
  "[data-slot=alert-dialog-trigger]",
  "[data-slot=sheet-trigger]",
  "[data-slot=popover-trigger]",
  // A showcase opener that sets state rather than rendering a trigger slot.
  "[data-corner-audit=open]",
].join(", ");
const overlays = [
  "[data-slot=popover-content]",
  "[data-slot=dialog-content]",
  "[data-slot=alert-dialog-content]",
  "[data-slot=sheet-content]",
].join(", ");

type Finding = {
  page: string;
  container: string;
  corner: string;
  piece: string;
  side: number;
  edge: number;
  radius: number;
  containerRadius: number;
  problems: string[];
};

function pages(dir: string, base = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const route = `${base}/${entry.name}`;
    if (entry.isDirectory()) {
      // r/ holds registry JSON; _next holds build assets.
      return entry.name === "r" || entry.name.startsWith("_")
        ? []
        : pages(path.join(dir, entry.name), route);
    }
    if (
      !entry.name.endsWith(".html") ||
      /^(?:404|_not-found)/u.test(entry.name)
    ) {
      return [];
    }
    return [route.replace(/(?:\/index)?\.html$/u, "") || "/"];
  });
}

/** Runs in the page: measures every governed corner and returns the misfits. */
function audit(selectors: { containers: string; tolerance: number }) {
  // Smooth corners draw a larger radius than the authored one; divide it out.
  const probe = document.createElement("div");
  probe.style.width = "calc(1px * var(--corner-scale, 1))";
  document.body.append(probe);
  const scale = probe.getBoundingClientRect().width || 1;
  probe.remove();
  // `round` computes as superellipse(1); anything higher is the smooth shape.
  const authored = (el: Element, px: number) => {
    const shape = getComputedStyle(el).getPropertyValue("corner-shape");
    return /superellipse\((?!1\))/u.test(shape) ? px / scale : px;
  };
  const clear = (colour: string) =>
    colour === "transparent" ||
    /rgba\([^)]*,\s*0\)$/u.test(colour) ||
    /\/\s*0\)$/u.test(colour);
  const painted = (el: Element) => {
    const style = getComputedStyle(el);
    if (
      style.visibility === "hidden" ||
      style.display === "none" ||
      Number.parseFloat(style.opacity) === 0
    ) {
      return false;
    }
    if (el.tagName === "IMG") {
      return true;
    }
    return (
      !clear(style.backgroundColor) ||
      style.backgroundImage !== "none" ||
      (Number.parseFloat(style.borderTopWidth) > 0 &&
        !clear(style.borderTopColor)) ||
      style.boxShadow !== "none"
    );
  };

  const findings = [];
  for (const container of document.querySelectorAll(selectors.containers)) {
    const box = container.getBoundingClientRect();
    if (box.width < 40 || box.height < 30) {
      continue;
    }
    const containerRadius = authored(
      container,
      Number.parseFloat(getComputedStyle(container).borderTopLeftRadius)
    );
    if (!containerRadius) {
      continue;
    }
    const name =
      (container instanceof HTMLElement && container.dataset.slot) || "panel";
    const size =
      container instanceof HTMLElement && container.dataset.size
        ? `/${container.dataset.size}`
        : "";
    for (const [x, y] of [
      ["left", "top"],
      ["right", "top"],
      ["left", "bottom"],
      ["right", "bottom"],
    ] as const) {
      let nearest: {
        el: Element;
        side: number;
        edge: number;
        rect: DOMRect;
      } | null = null;
      for (const el of container.querySelectorAll("*")) {
        // A nested container answers for its own corners.
        if (el.parentElement?.closest(selectors.containers) !== container) {
          continue;
        }
        // A CardLead belongs to the top corner, even when a short card puts
        // it within one radius of the bottom edge.
        if (
          name === "card" &&
          y === "bottom" &&
          el.closest("[data-slot=card-lead]")
        ) {
          continue;
        }
        if (!painted(el)) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) {
          continue;
        }
        const side =
          x === "left" ? rect.left - box.left : box.right - rect.right;
        const edge =
          y === "top" ? rect.top - box.top : box.bottom - rect.bottom;
        if (
          side < 0.5 ||
          edge < 0.5 ||
          side > containerRadius ||
          edge > containerRadius
        ) {
          continue;
        }
        if (!nearest || side + edge < nearest.side + nearest.edge) {
          nearest = { el, side, edge, rect };
        }
      }
      if (!nearest) {
        continue;
      }
      const corner =
        `border${y === "top" ? "Top" : "Bottom"}${x === "left" ? "Left" : "Right"}Radius` as const;
      const half = Math.min(nearest.rect.width, nearest.rect.height) / 2;
      const drawn = Number.parseFloat(getComputedStyle(nearest.el)[corner]);
      // A radius can't exceed half the piece; a pill or circle counts its half-height.
      const radius = Math.min(half, authored(nearest.el, drawn));
      const problems = [];
      if (Math.abs(nearest.side - nearest.edge) > selectors.tolerance) {
        problems.push("uneven: side and edge distances differ");
      }
      const expected = containerRadius - radius;
      const drift = Math.max(
        Math.abs(nearest.side - expected),
        Math.abs(nearest.edge - expected)
      );
      if (expected < 0) {
        problems.push("rounder than the corner it sits in");
      } else if (drift > selectors.tolerance) {
        problems.push(
          `not concentric: expected ${expected.toFixed(1)} from the edges`
        );
      }
      if (problems.length > 0) {
        const el = nearest.el;
        const slot = el instanceof HTMLElement ? el.dataset.slot : undefined;
        const parent = el.parentElement?.dataset.slot;
        findings.push({
          container: `${name}${size}`,
          corner: `${y}-${x}`,
          piece: `${slot ?? el.tagName.toLowerCase()}${parent ? ` in ${parent}` : ""}`,
          side: Number(nearest.side.toFixed(1)),
          edge: Number(nearest.edge.toFixed(1)),
          radius: Number(radius.toFixed(1)),
          containerRadius: Number(containerRadius.toFixed(1)),
          problems,
        });
      }
    }
  }
  return findings;
}

if (!existsSync(out)) {
  console.error(
    `No showcase build at ${path.relative(process.cwd(), out)}. Run: bun run --cwd apps/showcase build`
  );
  process.exit(1);
}

async function waitForFrames(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      })
  );
}

function parsePageConcurrency(total: number): number {
  const raw = process.env.PARKS_PAGE_CONCURRENCY;
  if (raw) {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed > 0) {
      return Math.min(parsed, total);
    }
  }
  return Math.min(6, Math.max(4, availableParallelism()), total);
}

const showcase = await resolveShowcaseUrl(urlArg, out);
const origin = showcase.url;
const options = { containers, tolerance };
const list = pages(out).toSorted();
const pageResults: { findings: Finding[]; unopened: string[] }[] = list.map(
  () => ({ findings: [], unopened: [] })
);

try {
  // PARKS_CHROMIUM points at a Chromium already on the machine.
  const browser = await chromium.launch(
    process.env.PARKS_CHROMIUM
      ? { executablePath: process.env.PARKS_CHROMIUM }
      : {}
  );
  try {
    let cursor = 0;
    const workerCount = parsePageConcurrency(list.length);
    const runWorker = async () => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      });
      try {
        const page = await context.newPage();
        const visibleOverlays = page.locator(overlays).locator("visible=true");
        while (cursor < list.length) {
          const pageIndex = cursor;
          cursor += 1;
          const route = list[pageIndex];
          const bucket = pageResults[pageIndex];
          if (!route || !bucket) {
            continue;
          }
          const response = await page.goto(`${origin}${route}`, {
            waitUntil: "load",
          });
          if (!response || !response.ok()) {
            throw new Error(
              `Failed to load ${route}: HTTP ${response ? response.status() : "no response"}`
            );
          }
          await page.addStyleTag({
            content:
              "*, ::before, ::after { transition: none !important; animation: none !important; }",
          });
          await waitHydrated(page);
          for (const finding of await page.evaluate(audit, options)) {
            bucket.findings.push({ page: route, ...finding });
          }
          // A collapsed sidebar rail carries a popover; the rail is inert until then.
          const hide = page.locator('[aria-label="Hide sidebar"]').first();
          if (await hide.isVisible()) {
            await hide.click();
            await waitForFrames(page);
          }
          const triggers = page.locator(overlayTriggers);
          const count = await triggers.count();
          for (let index = 0; index < count; index += 1) {
            const trigger = triggers.nth(index);
            // Hover opens hover popovers; a click opens the rest.
            await trigger.hover({ timeout: 1500 }).catch(() => null);
            await waitForFrames(page);
            if ((await visibleOverlays.count()) === 0) {
              await trigger.click({ timeout: 1500 }).catch(() => null);
              await visibleOverlays
                .first()
                .waitFor({ state: "visible", timeout: 500 })
                .catch(() => null);
            }
            if ((await visibleOverlays.count()) === 0) {
              bucket.unopened.push(`${route} trigger ${index + 1}`);
              continue;
            }
            await waitForFrames(page);
            for (const finding of await page.evaluate(audit, options)) {
              // The page behind the overlay was checked already.
              if (finding.container.includes("-content")) {
                bucket.findings.push({ page: route, ...finding });
              }
            }
            await page.keyboard.press("Escape");
            await page.mouse.move(0, 0);
            await visibleOverlays
              .first()
              .waitFor({ state: "hidden", timeout: 500 })
              .catch(() => null);
          }
        }
      } finally {
        await context.close();
      }
    };
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  } finally {
    await browser.close();
  }
} finally {
  await showcase.close();
}

const findings: Finding[] = [];
/** Overlay triggers that opened nothing, so their overlays went unchecked. */
const unopened: string[] = [];
for (const bucket of pageResults) {
  findings.push(...bucket.findings);
  unopened.push(...bucket.unopened);
}

// The same piece in the same place repeats across a list; report it once.
const unique = new Map<string, Finding & { count: number }>();
for (const finding of findings) {
  const { page: _page, corner: _corner, ...shape } = finding;
  const key = JSON.stringify({
    page: finding.page,
    ...shape,
    corner: finding.corner.split("-")[0],
  });
  const seen = unique.get(key);
  if (seen) {
    seen.count += 1;
  } else {
    unique.set(key, { ...finding, count: 1 });
  }
}

for (const finding of unique.values()) {
  const times = finding.count > 1 ? ` (×${finding.count})` : "";
  console.log(
    `${finding.page}  ${finding.container} ${finding.corner}  ${finding.piece}${times}\n  ${finding.side}px from the side, ${finding.edge}px from the ${finding.corner.split("-")[0]}, radius ${finding.radius} in a ${finding.containerRadius} corner: ${finding.problems.join("; ")}`
  );
}
console.log(
  `Corners: ${list.length} pages, ${unique.size} finding(s)${strict ? "" : " (report only)"}.`
);
for (const trigger of unopened) {
  console.log(`Not checked: ${trigger} opened no overlay.`);
}
if (strict && (unique.size > 0 || unopened.length > 0)) {
  process.exit(1);
}
