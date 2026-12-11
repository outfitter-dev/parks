import type { Page } from "playwright-core";

/**
 * Waits until React has hydrated the page's interactive controls, passive
 * effects have flushed, web fonts are ready, and the browser has painted.
 * Avoids fixed `networkidle` sleeps on static local showcase pages.
 */
export async function waitHydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    if (document.readyState !== "complete") {
      return false;
    }
    const hasReact = (element: Element) =>
      Object.keys(element).some(
        (key) =>
          key.startsWith("__reactFiber$") || key.startsWith("__reactProps$")
      );
    const root = document.querySelector("main") ?? document.body;
    if (!root || !hasReact(root)) {
      return false;
    }
    return [...root.querySelectorAll("button, input, select, textarea")].every(
      hasReact
    );
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Flush passive React effects (MessageChannel) and let the browser paint.
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }, 0);
    });
  });
}
