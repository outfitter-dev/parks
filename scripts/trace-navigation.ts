import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

import type { Page } from "playwright-core";

/** Capture the fixture-only shell scenario without retaining passing traces. */
export async function traceNavigation(page: Page, run: () => Promise<void>) {
  const directory = path.join(
    import.meta.dirname,
    "../rendered-artifacts/navigation"
  );
  const file = path.join(directory, "shell.zip");
  // A local rerun must not leave an earlier failure looking like fresh evidence.
  await rm(file, { force: true });
  await page.context().tracing.start({
    screenshots: true,
    snapshots: true,
    sources: false,
  });
  try {
    await run();
  } catch (error) {
    try {
      await mkdir(directory, { recursive: true });
      await page.context().tracing.stop({ path: file });
      console.error(`Navigation failure trace: ${file}`);
    } catch (traceError) {
      // A dead browser may refuse tracing. Preserve the failing assertion.
      console.error("Could not save navigation trace:", traceError);
    }
    throw error;
  }
  await page.context().tracing.stop();
}
