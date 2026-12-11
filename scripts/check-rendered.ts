/**
 * Runs all rendered browser checks against one shared static showcase server
 * with bounded parallelism matching CPU cores. Preserves every standalone
 * `check:*` script and keeps `check:contrast` report-only.
 *
 *   bun scripts/check-rendered.ts
 *   bun scripts/check-rendered.ts http://127.0.0.1:3100
 */
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import path from "node:path";
import process from "node:process";

import { resolveShowcaseUrl } from "./showcase-server";

const repo = path.join(import.meta.dirname, "..");

type CheckSpec = {
  name: string;
  args: string[];
  reportOnly?: boolean;
};

type CheckResult = {
  spec: CheckSpec;
  code: number;
  durationMs: number;
  stdout: string;
  stderr: string;
};

function runCheck(spec: CheckSpec): Promise<CheckResult> {
  const startedAt = performance.now();
  return new Promise<CheckResult>((resolve, reject) => {
    const child = spawn(process.execPath, spec.args, {
      cwd: repo,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => {
      outChunks.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      errChunks.push(chunk);
    });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      resolve({
        spec,
        code: code ?? (signal ? 1 : 0),
        durationMs: performance.now() - startedAt,
        stdout: Buffer.concat(outChunks).toString("utf8"),
        stderr: Buffer.concat(errChunks).toString("utf8"),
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
  return Math.max(1, Math.min(availableParallelism(), total));
}

function statusLabel(result: CheckResult): string {
  if (result.code === 0) {
    return "PASS";
  }
  return result.spec.reportOnly ? "WARN (report only)" : "FAIL";
}

const urlArg = process.argv
  .slice(2)
  .find((argument) => !argument.startsWith("--"));
const showcase = await resolveShowcaseUrl(urlArg);
const startedAt = performance.now();

// Ordered longest-first so bounded workers finish with minimal tail latency.
const checks: CheckSpec[] = [
  { name: "overlays", args: ["scripts/check-menu-overlays.ts", showcase.url] },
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
  },
  {
    name: "corners",
    args: ["scripts/check-corners.ts", "--strict", showcase.url],
  },
  { name: "forms", args: ["scripts/check-form-controls.ts", showcase.url] },
  { name: "coexistence", args: ["scripts/check-overlay-coexistence.ts"] },
  { name: "spacing", args: ["scripts/check-spacing.tsx"] },
];

const results: (CheckResult | null)[] = checks.map(() => null);
const concurrency = parseConcurrency(checks.length);

try {
  let cursor = 0;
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
      console.log(`\n=== ${spec.name} [${status} in ${seconds}s] ===`);
      if (result.stdout.trim()) {
        process.stdout.write(result.stdout);
        if (!result.stdout.endsWith("\n")) {
          process.stdout.write("\n");
        }
      }
      if (result.stderr.trim()) {
        process.stderr.write(result.stderr);
        if (!result.stderr.endsWith("\n")) {
          process.stderr.write("\n");
        }
      }
      if (
        result.code !== 0 &&
        spec.reportOnly &&
        process.env.GITHUB_ACTIONS === "true"
      ) {
        console.log(
          `::warning::Rendered check '${spec.name}' reported findings (report-only).`
        );
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => runWorker()));
} finally {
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

if (failed.length > 0) {
  console.error(
    `Failed rendered check(s): ${failed.map((item) => item.spec.name).join(", ")}`
  );
  process.exitCode = 1;
}
