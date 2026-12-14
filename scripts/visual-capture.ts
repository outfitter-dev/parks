/**
 * Captures showcase specimens for the visual change report: every titled
 * section on the chosen routes, in light and dark, resting and with its first
 * control hovered and keyboard-focused. Each capture also records the Parks
 * slots rendered inside it and, per slot, the resolved paint and box values
 * the browser used, so a later diff can say which ones actually moved.
 */
/* eslint-disable no-await-in-loop -- one page visits sections in order, so screenshots stay stable */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Browser, Page } from "playwright-core";

import { waitHydrated } from "./wait-hydrated";

const themes = ["light", "dark"] as const;
const states = ["resting", "hover", "focus"] as const;

type Theme = (typeof themes)[number];
type State = (typeof states)[number];

type Capture = {
  /** route|section|theme|state, the key both sides are matched on. */
  key: string;
  route: string;
  section: string;
  theme: Theme;
  state: State;
  file: string;
  width: number;
  height: number;
  /** data-slot values rendered inside the section. */
  slots: string[];
  /** slot → property → distinct resolved values, read in this state. */
  values: Record<string, Record<string, string>>;
};

/** Pins what changes between runs without a code change. */
const still = `*, *::before, *::after {
  transition: none !important;
  animation: none !important;
  caret-color: transparent !important;
}`;

const interactive = [
  "button:not([disabled])",
  "a[href]",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="radio"]',
  '[role="tab"]',
  // Focusable widgets such as resize handles (role="separator").
  '[tabindex]:not([tabindex="-1"]):not([aria-disabled="true"])',
].join(", ");

function slug(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "");
}

/** What a reviewer sees move: paint, edges and size. */
const measured = [
  "color",
  "background-color",
  "border-top-color",
  "border-top-width",
  "border-top-left-radius",
  "box-shadow",
  "outline-color",
  "outline-width",
  "padding-top",
  "padding-left",
  "gap",
  "height",
  "width",
] as const;

/** Reads slots and resolved values per slot across a section. */
async function readSection(
  page: Page,
  index: number
): Promise<{
  slots: string[];
  values: Record<string, Record<string, string>>;
}> {
  return await page
    .locator("main section")
    .nth(index)
    .evaluate((section, names) => {
      const elements = [section, ...section.querySelectorAll("[data-slot]")];
      const slots = [
        ...new Set(
          elements.flatMap((element) => {
            const value =
              element instanceof HTMLElement || element instanceof SVGElement
                ? element.dataset.slot
                : undefined;
            return value ? [value] : [];
          })
        ),
      ].toSorted();
      const values: Record<string, Record<string, string>> = {};
      for (const slot of slots) {
        const owners = elements.filter(
          (element) =>
            (element instanceof HTMLElement || element instanceof SVGElement) &&
            element.dataset.slot === slot
        );
        const entry: Record<string, string> = {};
        for (const name of names) {
          // A slot can render several times; keep every distinct value.
          const seen = new Set(
            owners.map((element) =>
              getComputedStyle(element).getPropertyValue(name).trim()
            )
          );
          entry[name] = [...seen].toSorted().join(" | ");
        }
        values[slot] = entry;
      }
      return { slots, values };
    }, measured);
}

async function shoot(
  page: Page,
  index: number,
  file: string
): Promise<{ width: number; height: number }> {
  const section = page.locator("main section").nth(index);
  await section.scrollIntoViewIfNeeded({ timeout: 3000 });
  await section.screenshot({
    path: file,
    animations: "disabled",
    timeout: 3000,
  });
  const box = await section.boundingBox();
  return {
    width: Math.round(box?.width ?? 0),
    height: Math.round(box?.height ?? 0),
  };
}

/**
 * Captures every section on the routes, writing PNGs under `dir` and
 * returning one record per section, theme and state.
 */
export async function captureShowcase(
  browser: Browser,
  url: string,
  routes: readonly string[],
  dir: string
): Promise<{ captures: Capture[]; skipped: string[] }> {
  mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  });
  const captures: Capture[] = [];
  const skipped: string[] = [];
  try {
    for (const route of routes) {
      for (const theme of themes) {
        await page.emulateMedia({
          colorScheme: theme,
          reducedMotion: "reduce",
        });
        await page.goto(`${url}${route}`);
        await waitHydrated(page);
        await page.addStyleTag({ content: still });
        const titles = await page
          .locator("main section")
          .evaluateAll((sections) =>
            sections.map(
              (section, at) =>
                section
                  .querySelector("h2, h3, [data-slot=section-header-title]")
                  ?.textContent?.trim() || `section ${at + 1}`
            )
          );
        for (const [index, title] of titles.entries()) {
          for (const state of states) {
            const control = page
              .locator("main section")
              .nth(index)
              .locator(interactive)
              .first();
            if (state !== "resting" && (await control.count()) === 0) {
              continue;
            }
            const key = [route, title, theme, state].join("|");
            const file = path.join(
              dir,
              `${slug(route)}--${index}-${slug(title)}--${theme}--${state}.png`
            );
            let size: { width: number; height: number };
            let read: Awaited<ReturnType<typeof readSection>>;
            try {
              if (state === "hover") {
                await control.hover({ timeout: 3000 });
              } else if (state === "focus") {
                // A key press first, so the browser treats focus as keyboard focus.
                await page.keyboard.press("Shift");
                await control.focus({ timeout: 3000 });
              }
              size = await shoot(page, index, file);
              read = await readSection(page, index);
            } catch {
              // A control that opens or hides its own section: skip the state.
              skipped.push(key);
              await page.keyboard.press("Escape");
              continue;
            }
            captures.push({
              key,
              route,
              section: title,
              theme,
              state,
              file,
              ...size,
              ...read,
            });
            await page.mouse.move(0, 0);
            await page.evaluate(() => {
              if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
              }
            });
          }
        }
      }
    }
  } finally {
    await page.close();
  }
  writeFileSync(
    path.join(dir, "captures.json"),
    JSON.stringify({ captures, skipped }, null, 2)
  );
  return { captures, skipped };
}

export type { Capture, State, Theme };
