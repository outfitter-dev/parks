/**
 * Runs all rendered browser checks against one shared static showcase server
 * with bounded parallelism to avoid oversubscribing CPU cores. Preserves every
 * standalone `check:*` script and keeps `check:contrast` report-only.
 *
 * Audits a built static export (`apps/showcase/out`, or `PARKS_EXPORT`), so
 * run `bun run build` first (even when passing an external URL, since focus
 * and corner checks discover routes from the built export).
 *
 *   bun scripts/check-rendered.ts
 *   bun scripts/check-rendered.ts http://127.0.0.1:3100
 */
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import process from "node:process";

import { resolveShowcaseUrl } from "./showcase-server";

const repo = path.join(import.meta.dirname, "..");
const exportDir =
  process.env.PARKS_EXPORT ?? path.join(repo, "apps/showcase/out");

type CheckSpec = {
  name: string;
  args: string[];
  env?: Record<string, string>;
  reportOnly?: boolean;
};

type CheckResult = {
  spec: CheckSpec;
  code: number;
  durationMs: number;
  output: string;
};

const activeChildren = new Set<ChildProcess>();

function terminateChildren(): void {
  for (const child of activeChildren) {
    if (!child.killed && child.exitCode === null) {
      child.kill("SIGTERM");
    }
  }
}

function runCheck(spec: CheckSpec): Promise<CheckResult> {
  const startedAt = performance.now();
  return new Promise<CheckResult>((resolve, reject) => {
    const child = spawn(process.execPath, spec.args, {
      cwd: repo,
      env: { ...process.env, ...spec.env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    activeChildren.add(child);
    const chunks: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    child.on("error", (error) => {
      activeChildren.delete(child);
      reject(error);
    });
    child.on("close", (code, signal) => {
      activeChildren.delete(child);
      resolve({
        spec,
        code: code ?? (signal ? 1 : 0),
        durationMs: performance.now() - startedAt,
        output: Buffer.concat(chunks).toString("utf8"),
      });
    });
  });
}

function parseConcurrency(total: number): number {
  const raw = process.env.PARKS_RENDERED_CONCURRENCY;
  if (raw) {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed > 0) {
      return Math.min(parsed, total);
    }
  }
  // Cap at 3 concurrent browser checks so 4-vCPU runners stay responsive.
  return Math.max(1, Math.min(3, availableParallelism(), total));
}

function statusLabel(result: CheckResult): string {
  if (result.code === 0) {
    return "PASS";
  }
  return result.spec.reportOnly ? "WARN (report only)" : "FAIL";
}

if (!existsSync(exportDir)) {
  console.error(
    `No showcase build at ${path.relative(process.cwd(), exportDir)}. Run: bun run build`
  );
  process.exit(1);
}

const urlArg = process.argv
  .slice(2)
  .find((argument) => !argument.startsWith("--"));
const showcase = await resolveShowcaseUrl(urlArg, exportDir);
const startedAt = performance.now();
const pageConcurrencyEnv: Record<string, string> = process.env
  .PARKS_PAGE_CONCURRENCY
  ? {}
  : { PARKS_PAGE_CONCURRENCY: "2" };

// Ordered longest-first so bounded workers finish with minimal tail latency.
const checks: CheckSpec[] = [
  { name: "overlays", args: ["scripts/check-menu-overlays.ts", showcase.url] },
  { name: "brand-hover", args: ["scripts/check-brand-hover.ts", showcase.url] },
  { name: "data-table", args: ["scripts/check-data-table.ts", showcase.url] },
  {
    name: "contrast",
    args: ["scripts/check-contrast.ts"],
    reportOnly: true,
  },
  {
    name: "conversation",
    args: ["scripts/check-conversation.ts", showcase.url],
  },
  { name: "navigation", args: ["scripts/check-navigation.ts", showcase.url] },
  {
    name: "questionnaire",
    args: ["scripts/check-questionnaire.ts", showcase.url],
  },
  { name: "glyphs", args: ["scripts/glyph-offsets.tsx", "--check"] },
  {
    name: "focus",
    args: ["scripts/check-focus.ts", "--strict", showcase.url],
    env: pageConcurrencyEnv,
  },
  { name: "overflow", args: ["scripts/check-overflow.ts", showcase.url] },
  {
    name: "corners",
    args: ["scripts/check-corners.ts", "--strict", showcase.url],
    env: pageConcurrencyEnv,
  },
  { name: "forms", args: ["scripts/check-form-controls.ts", showcase.url] },
  { name: "coexistence", args: ["scripts/check-overlay-coexistence.ts"] },
  { name: "spacing", args: ["scripts/check-spacing.tsx"] },
];

const results: (CheckResult | null)[] = checks.map(() => null);
const concurrency = parseConcurrency(checks.length);
let cursor = 0;
let signalExitCode: number | null = null;

const onSignal = (signal: NodeJS.Signals) => {
  cursor = checks.length;
  terminateChildren();
  signalExitCode = signal === "SIGINT" ? 130 : 143;
  process.exitCode = signalExitCode;
};
process.on("SIGINT", onSignal);
process.on("SIGTERM", onSignal);

try {
  const runWorker = async () => {
    while (cursor < checks.length) {
      const index = cursor;
      cursor += 1;
      const spec = checks[index];
      if (!spec) {
        continue;
      }
      // Each worker drains one check at a time from the shared queue.
      // eslint-disable-next-line no-await-in-loop
      const result = await runCheck(spec);
      results[index] = result;
      const seconds = (result.durationMs / 1000).toFixed(2);
      const status = statusLabel(result);
      const header = `\n=== ${spec.name} [${status} in ${seconds}s] ===\n`;
      const body = result.output.trim()
        ? `${result.output}${result.output.endsWith("\n") ? "" : "\n"}`
        : "";
      process.stdout.write(`${header}${body}`);
      if (
        result.code !== 0 &&
        spec.reportOnly &&
        process.env.GITHUB_ACTIONS === "true"
      ) {
        process.stdout.write(
          `::warning::Rendered check '${spec.name}' reported findings (report-only).\n`
        );
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => runWorker()));
} catch (error) {
  terminateChildren();
  throw error;
} finally {
  process.off("SIGINT", onSignal);
  process.off("SIGTERM", onSignal);
  terminateChildren();
  await showcase.close();
}

const completed = results.filter((item): item is CheckResult => item !== null);
const failed = completed.filter(
  (result) => result.code !== 0 && !result.spec.reportOnly
);
const warned = completed.filter(
  (result) => result.code !== 0 && result.spec.reportOnly
);
const totalSeconds = ((performance.now() - startedAt) / 1000).toFixed(2);

console.log(
  `\nRendered checks: ${completed.length} ran with concurrency ${concurrency} in ${totalSeconds}s (${failed.length} failed, ${warned.length} report-only warnings).`
);

if (signalExitCode !== null) {
  process.exitCode = signalExitCode;
} else if (failed.length > 0) {
  console.error(
    `Failed rendered check(s): ${failed.map((item) => item.spec.name).join(", ")}`
  );
  process.exitCode = 1;
}
