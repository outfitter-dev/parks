/**
 * Audit keyboard focus indicators on the built showcase
 * (`bun run --cwd apps/showcase build` first). Every focusable element on
 * every page is focused as the keyboard would, and the style change on it or
 * on a near ancestor is read back. The report groups elements by the indicator
 * they show and lists the ones that show none, show two, or use a width
 * outside the three shared shapes (`focus-ring`, `focus-ring-sm`,
 * `focus-outline`). Pass `--strict` to fail on findings, and a URL to audit a
 * deployed preview.
 */
/* eslint-disable no-await-in-loop -- workers visit routes in parallel, focusing one element at a time per page */
import { strict as assert } from "node:assert";
import { readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";

import { resolveShowcaseUrl } from "./showcase-server";
import { waitHydrated } from "./wait-hydrated";

const exportDir =
  process.env.PARKS_EXPORT ??
  path.join(import.meta.dirname, "../apps/showcase/out");

type Reading = {
  /** A short description of the element: tag, slot and visible name. */
  element: string;
  /** Ring widths in px drawn on the element or an ancestor. */
  rings: number[];
  /** Outline widths in px drawn on the element or an ancestor. */
  outlines: number[];
  /** Other visible changes, such as a background or underline. */
  other: string[];
};

function pages(dir: string, base = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const route = `${base}/${entry.name}`;
    if (entry.isDirectory()) {
      return entry.name.startsWith("_")
        ? []
        : pages(path.join(dir, entry.name), route);
    }
    if (!entry.name.endsWith(".html") || /^(?:404|_)/u.test(entry.name)) {
      return [];
    }
    return [route.replace(/(?:\/index)?\.html$/u, "") || "/"];
  });
}

/** Runs in the page: focus each element and describe what changed. */
async function readFocus(): Promise<Reading[]> {
  const depth = 8;
  const watched = [
    "boxShadow",
    "outlineStyle",
    "outlineWidth",
    "outlineColor",
    "backgroundColor",
    "borderTopColor",
    "textDecorationLine",
    "color",
    "opacity",
  ] as const;
  // The element, its ancestors, and its neighbours: a wrapper or a nearby slot
  // may draw the indicator for a visually hidden input.
  const chain = (element: Element) => {
    const out: Element[] = [];
    let at: Element | null = element;
    while (at && out.length <= depth) {
      out.push(at);
      at = at.parentElement;
    }
    const near = [
      ...(element.parentElement?.parentElement?.querySelectorAll("*") ?? []),
    ].filter((other) => !out.includes(other));
    return [...out, ...near.slice(0, 64)];
  };
  const snapshot = (elements: Element[]) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return Object.fromEntries(watched.map((key) => [key, style[key]]));
    });
  /** Each `0 0 0 Npx colour` layer of a box shadow, as written. */
  const ringLayers = (shadow: string) =>
    shadow
      .split(/,(?![^(]*\))/u)
      .map((layer) => layer.trim())
      .filter((layer) => /\b0px 0px 0px [1-9]/u.test(layer));
  const ringWidth = (layer: string) =>
    Number(/0px 0px 0px (\d+(?:\.\d+)?)px/u.exec(layer)?.[1] ?? 0);
  const name = (element: Element) => {
    const slot = element.closest<HTMLElement>("[data-slot]")?.dataset.slot;
    const label = (
      element.getAttribute("aria-label") ??
      element.textContent ??
      ""
    )
      .trim()
      .replaceAll(/\s+/gu, " ")
      .slice(0, 32);
    return `${element.tagName.toLowerCase()}${slot ? `[${slot}]` : ""} “${label}”`;
  };

  const focusable = [
    ...document.querySelectorAll<HTMLElement>(
      'main a[href], main button, main input, main select, main textarea, main [tabindex]:not([tabindex="-1"]), main [contenteditable="true"]'
    ),
  ].filter(
    (element) =>
      !element.matches(":disabled, [aria-disabled=true], [inert] *") &&
      element.checkVisibility({ visibilityProperty: true }) &&
      element.getClientRects().length > 0
  );

  const readings: Reading[] = [];
  for (const element of focusable) {
    const elements = chain(element);
    (document.activeElement as HTMLElement | null)?.blur();
    const before = snapshot(elements);
    element.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    if (document.activeElement !== element) {
      continue;
    }
    let after = snapshot(elements);
    // A component may mark its focused part on the next render.
    if (JSON.stringify(after) === JSON.stringify(before)) {
      await new Promise((resolve) => {
        setTimeout(resolve, 80);
      });
      after = snapshot(elements);
    }
    const reading: Reading = {
      element: name(element),
      rings: [],
      outlines: [],
      other: [],
    };
    for (const [index, now] of after.entries()) {
      const was = before[index];
      // An invisible element, such as a native input laid over its mark.
      if (!was || now.opacity === "0") {
        continue;
      }
      if (now.boxShadow !== was.boxShadow) {
        const had = new Set(ringLayers(was.boxShadow ?? ""));
        reading.rings.push(
          ...ringLayers(now.boxShadow ?? "")
            .filter((layer) => !had.has(layer))
            .map(ringWidth)
        );
      }
      const outlined =
        now.outlineStyle !== "none" && Number.parseFloat(now.outlineWidth) > 0;
      const wasOutlined =
        was.outlineStyle !== "none" && Number.parseFloat(was.outlineWidth) > 0;
      if (outlined && !wasOutlined) {
        reading.outlines.push(Number.parseFloat(now.outlineWidth));
      }
      for (const key of [
        "backgroundColor",
        "textDecorationLine",
        "opacity",
      ] as const) {
        if (now[key] !== was[key]) {
          reading.other.push(key);
        }
      }
    }
    readings.push(reading);
  }
  (document.activeElement as HTMLElement | null)?.blur();
  return readings;
}

function shape(reading: Reading) {
  const parts = [
    ...reading.rings.map((width) => `ring ${width}px`),
    ...reading.outlines.map((width) => `outline ${width}px`),
  ];
  if (parts.length > 0) {
    return parts.join(" + ");
  }
  return reading.other.length > 0
    ? `only ${[...new Set(reading.other)].join(", ")}`
    : "none";
}

function problem(reading: Reading) {
  const marks = reading.rings.length + reading.outlines.length;
  if (marks === 0) {
    return reading.other.length > 0 ? "" : "no focus indicator";
  }
  if (marks > 1) {
    return "more than one focus indicator";
  }
  if (reading.rings.some((width) => width !== 2 && width !== 3)) {
    return "ring width outside focus-ring and focus-ring-sm";
  }
  if (reading.outlines.some((width) => width !== 2)) {
    return "outline width outside focus-outline";
  }
  return "";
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

const strict = process.argv.includes("--strict");
const urlArg = process.argv
  .slice(2)
  .find((argument) => !argument.startsWith("--"));
const showcase = await resolveShowcaseUrl(urlArg, exportDir);
const url = showcase.url;

let findings = 0;
try {
  const routes = pages(exportDir).toSorted();
  assert.ok(routes.length > 0, "the showcase export has no pages");
  const routeReadings: Reading[][] = routes.map(() => []);
  // PARKS_CHROMIUM points at a Chromium already on the machine.
  const browser = await chromium.launch(
    process.env.PARKS_CHROMIUM
      ? { executablePath: process.env.PARKS_CHROMIUM }
      : {}
  );
  try {
    let cursor = 0;
    const workerCount = parsePageConcurrency(routes.length);
    const runWorker = async () => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      });
      try {
        const page = await context.newPage();
        while (cursor < routes.length) {
          const routeIndex = cursor;
          cursor += 1;
          const route = routes[routeIndex];
          if (!route) {
            continue;
          }
          await page.goto(`${url}${route}`, { waitUntil: "load" });
          // A transition would report the indicator's first frame.
          await page.addStyleTag({
            content:
              "*, *::before, *::after { transition: none !important; animation: none !important; }",
          });
          await waitHydrated(page);
          routeReadings[routeIndex] = await page.evaluate(readFocus);
        }
      } finally {
        await context.close();
      }
    };
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

    const shapes = new Map<string, number>();
    let total = 0;
    for (const [routeIndex, route] of routes.entries()) {
      const seen = new Set<string>();
      for (const reading of routeReadings[routeIndex] ?? []) {
        total += 1;
        const kind = shape(reading);
        shapes.set(kind, (shapes.get(kind) ?? 0) + 1);
        const issue = problem(reading);
        const key = `${issue}:${reading.element.replace(/“.*”/u, "")}:${kind}`;
        if (issue && !seen.has(key)) {
          seen.add(key);
          findings += 1;
          console.error(`${route}  ${reading.element}  ${kind}\n  ${issue}`);
        }
      }
    }
    console.log(
      `Focus indicators: ${total} elements on ${routes.length} pages, ${findings} findings`
    );
    for (const [kind, count] of [...shapes].toSorted(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    )) {
      console.log(`  ${String(count).padStart(5)}  ${kind}`);
    }
  } finally {
    await browser.close();
  }
} finally {
  await showcase.close();
}
process.exitCode = strict && findings > 0 ? 1 : 0;
