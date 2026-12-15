#!/usr/bin/env node
/**
 * The `parks` command.
 *
 *   parks check [options] [paths…]   apply the source rules to .ts/.tsx/.js/.jsx files
 *   parks contrast <css-file>        score the colour roles in light and dark
 *   parks inspect <component>        what a component exports, builds on and reads
 *   parks why <token|role|class>     trace a role back to the theme seeds
 *   parks search <words…>            find components and guide sections
 *
 * `check` defaults to ./src, ./app and ./components, and also reports advisory
 * repeated utility class groups (never changing the exit code). Flags:
 *   --json                  emit violations and advisories as JSON
 *   --min-count <n>         minimum occurrences for repeated class groups (default 3)
 *   --min-files <n>         minimum distinct files for repeated class groups (default 2)
 *   --min-classes <n>       minimum classes in a group (default 2)
 *   --max-classes <n>       maximum classes in a group (default 12)
 * app's compiled CSS and needs `playwright-core` with Chromium installed
 * (`npx playwright-core install chromium`).
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import type { Browser, BrowserType } from "playwright-core";

import { contrastReport } from "#internal/contrast-report";
import { checkContrast, contrastPairs, probeContrast } from "#rules/contrast";
import type { Mode } from "#rules/contrast";
import { discover, discoverUsage } from "#rules/discover-cli";
import { findRepeatedClassGroups } from "#rules/repeated-classes";
import type { RepeatedClassOptions } from "#rules/repeated-classes";
import { checkSource } from "#rules/source";

const skip = new Set(["node_modules", "dist", ".next", "coverage", ".git"]);
const sourceFile = /\.(?:tsx?|jsx?)$/u;

function files(target: string): string[] {
  if (!statSync(target).isDirectory()) {
    return sourceFile.test(target) ? [target] : [];
  }
  return readdirSync(target)
    .toSorted()
    .flatMap((name) => (skip.has(name) ? [] : files(path.join(target, name))));
}

function parsePositiveInt(flag: string, raw: string | undefined): number {
  const value = raw?.trim() ?? "";
  const parsed = Number(value);
  if (!/^\+?\d+$/u.test(value) || !Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`${flag} expects a positive integer`);
  }
  return parsed;
}

function emptyScanMessage(targets: readonly string[]): string {
  if (targets.length === 0) {
    return "No source files found in the default targets (./src, ./app, ./components). Pass one or more paths containing .ts, .tsx, .js or .jsx files, for example: parks check apps/web.";
  }
  return `No source files found in ${targets.join(", ")}. Pass paths containing .ts, .tsx, .js or .jsx files.`;
}

function parseCheckArgs(args: readonly string[]): {
  json: boolean;
  targets: string[];
  options: RepeatedClassOptions;
} {
  let json = false;
  const targets: string[] = [];
  let minCount: number | undefined;
  let minFiles: number | undefined;
  let minClasses: number | undefined;
  let maxClasses: number | undefined;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (arg === "--json") {
      json = true;
    } else if (arg === "--min-count") {
      minCount = parsePositiveInt(arg, args[index + 1]);
      index += 1;
    } else if (arg === "--min-files") {
      minFiles = parsePositiveInt(arg, args[index + 1]);
      index += 1;
    } else if (arg === "--min-classes") {
      minClasses = parsePositiveInt(arg, args[index + 1]);
      index += 1;
    } else if (arg === "--max-classes") {
      maxClasses = parsePositiveInt(arg, args[index + 1]);
      index += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      targets.push(arg);
    }
  }

  return {
    json,
    targets,
    options: { minCount, minFiles, minClasses, maxClasses },
  };
}

function resolveCheckTargets(targets: readonly string[]) {
  const roots = targets.length > 0 ? targets : ["src", "app", "components"];
  const errors: string[] = [];
  const sources = new Set<string>();
  for (const target of roots) {
    if (!existsSync(target)) {
      if (targets.length > 0) {
        errors.push(
          `Target does not exist: ${target}. Check the path or pass an existing source file or directory.`
        );
      }
      continue;
    }
    for (const file of files(target)) {
      sources.add(file);
    }
  }
  if (sources.size === 0 && errors.length === 0) {
    errors.push(emptyScanMessage(targets));
  }
  return { targetFiles: [...sources].toSorted(), errors };
}

function check(args: readonly string[]) {
  let parsed: ReturnType<typeof parseCheckArgs>;
  try {
    parsed = parseCheckArgs(args);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }

  const { targetFiles, errors } = resolveCheckTargets(parsed.targets);
  const sources = targetFiles.map((file) => ({
    file,
    content: readFileSync(file, "utf8"),
  }));

  const problems: {
    file: string;
    line: number;
    rule: string;
    match: string;
    message: string;
  }[] = [];
  for (const { file, content } of sources) {
    for (const violation of checkSource(content)) {
      problems.push({ file, ...violation });
    }
  }

  const advisories = findRepeatedClassGroups(sources, parsed.options);

  if (parsed.json) {
    console.log(
      JSON.stringify(
        {
          files: targetFiles.length,
          problems,
          advisories,
          errors,
        },
        null,
        2
      )
    );
    return errors.length > 0 || problems.length > 0 ? 1 : 0;
  }

  for (const error of errors) {
    console.error(`parks check: ${error}`);
  }
  if (targetFiles.length === 0) {
    console.log("parks check: 0 files checked");
    return 1;
  }

  for (const violation of problems) {
    console.log(
      `${violation.file}:${violation.line}  ${violation.rule}  ${violation.match}\n  ${violation.message}`
    );
  }
  for (const advisory of advisories) {
    console.log(
      `advisory  ${advisory.rule}  ${advisory.message}\n  category: ${advisory.category} · tokenizable: ${advisory.tokenizable ? "yes" : "no"} · impact: ${advisory.impact} · suggest: ${advisory.suggestedName}`
    );
  }
  const fileSummary = `${targetFiles.length} file${targetFiles.length === 1 ? "" : "s"} checked`;
  const problemSummary =
    problems.length === 0
      ? "no problems"
      : `${problems.length} problem${problems.length === 1 ? "" : "s"}`;
  const advisoryNote =
    advisories.length === 0
      ? ""
      : ` (${advisories.length} advisory repeated class group${advisories.length === 1 ? "" : "s"})`;
  console.log(`parks check: ${fileSummary}, ${problemSummary}${advisoryNote}`);
  return errors.length === 0 && problems.length === 0 ? 0 : 1;
}

async function contrast(args: string[]) {
  const [cssFile, flag, file] = args;
  if (
    !cssFile ||
    (args.length !== 1 &&
      (flag !== "--exceptions" || !file || args.length !== 3))
  ) {
    console.error(
      "usage: parks contrast <compiled-css-file> [--exceptions file.json]"
    );
    return 2;
  }
  const css = readFileSync(cssFile, "utf8");
  let chromium: BrowserType<Browser>;
  try {
    ({ chromium } = await import("playwright-core"));
  } catch (error) {
    if (
      !(
        error instanceof Error &&
        "code" in error &&
        error.code === "ERR_MODULE_NOT_FOUND" &&
        error.message.includes("playwright-core")
      )
    ) {
      throw error;
    }
    console.error(`parks contrast requires the optional playwright-core peer and Chromium.
Install them before retrying:
  bun add -d playwright-core
  bunx playwright-core install chromium-headless-shell`);
    return 2;
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<!doctype html><html><head><style>${css}</style></head><body></body></html>`
    );
    // One page, one mode at a time: the root class and colour scheme are
    // page state, so the modes cannot be sampled in parallel.
    const sample = async (mode: Mode) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.evaluate((name) => {
        document.documentElement.className = name;
      }, mode);
      return page.evaluate(probeContrast, { pairs: contrastPairs, mode });
    };
    const light = await sample("light");
    const dark = await sample("dark");
    const results = checkContrast([...light, ...dark]);
    try {
      const input: unknown = file ? JSON.parse(readFileSync(file, "utf8")) : [];
      const { failures, exceptions } = contrastReport(results, input);
      for (const problem of failures) {
        console.log(problem);
      }
      for (const exception of exceptions) {
        console.log(`Exception: ${exception}`);
      }
      console.log(
        failures.length || exceptions.length
          ? `parks contrast: ${failures.length} failed, ${exceptions.length} excepted out of ${results.length} pairs`
          : `parks contrast: ${results.length} pairs pass in light and dark`
      );
      return failures.length ? 1 : 0;
    } catch (error) {
      console.error(
        "parks contrast:",
        error instanceof Error ? error.message : String(error)
      );
      return 2;
    }
  } finally {
    await browser.close();
  }
}

const [command, ...rest] = process.argv.slice(2);
if (command === "check") {
  process.exitCode = check(rest);
} else if (command === "contrast") {
  process.exitCode = await contrast(rest);
} else {
  const code = discover(command, rest);
  if (code === undefined) {
    console.error(
      `usage: parks check [paths…] | parks contrast <compiled-css-file> [--exceptions file.json]\n${discoverUsage}`
    );
  }
  process.exitCode = code ?? 2;
}
