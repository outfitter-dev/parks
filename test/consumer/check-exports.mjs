import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const manifestPath = fileURLToPath(
  import.meta.resolve("@outfitter/parks/package.json")
);
const packageRoot = path.dirname(manifestPath);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

function publicFiles(group) {
  const directory = path.join(packageRoot, "dist", group);
  if (!existsSync(directory)) {
    return { runtime: [], typeOnly: [] };
  }
  const files = readdirSync(directory);
  const runtime = files
    .filter((name) => name.endsWith(".js"))
    .map((name) => name.slice(0, -3));
  const declarations = files
    .filter((name) => name.endsWith(".d.ts"))
    .map((name) => name.slice(0, -5));
  return {
    runtime: runtime.toSorted(),
    typeOnly: declarations.filter((name) => !runtime.includes(name)).toSorted(),
  };
}

const groups = ["components", "lib", "hooks", "rules"];
const requiredRuntimeGroups = new Set(["components", "lib", "rules"]);
const runtime = [];
const typeOnly = [];
for (const group of groups) {
  const pattern = manifest.exports[`./${group}/*`];
  if (!pattern?.types || !pattern.default) {
    throw new Error(`missing public ${group} export pattern`);
  }
  const files = publicFiles(group);
  if (requiredRuntimeGroups.has(group) && files.runtime.length === 0) {
    throw new Error(`public ${group} export has no packed runtime files`);
  }
  for (const name of files.runtime) {
    if (group === "rules" && name === "cli") {
      continue;
    }
    const declaration = path.join(packageRoot, "dist", group, `${name}.d.ts`);
    if (!existsSync(declaration)) {
      throw new Error(`${group}/${name} has no public type declaration`);
    }
    runtime.push(`@outfitter/parks/${group}/${name}`);
  }
  typeOnly.push(...files.typeOnly.map((name) => `${group}/${name}`));
}

if (runtime.length === 0) {
  throw new Error("found no runtime entry points to import");
}
await Promise.all(runtime.map((specifier) => import(specifier)));
await import("@outfitter/parks/oxlint");

const styles = ["styles.css", "globals.css"];
const themes = readdirSync(path.join(packageRoot, "src/themes"))
  .filter((name) => name.endsWith(".css"))
  .map((name) => `themes/${name}`);
for (const name of [...styles, ...themes]) {
  const resolved = fileURLToPath(
    import.meta.resolve(`@outfitter/parks/${name}`)
  );
  if (!existsSync(resolved) || readFileSync(resolved, "utf8").length === 0) {
    throw new Error(`${name} did not resolve to a non-empty CSS file`);
  }
}

const cli = path.join(packageRoot, manifest.bin.parks);
const cliResult = spawnSync(process.execPath, [cli], { encoding: "utf8" });
if (
  cliResult.status !== 2 ||
  !cliResult.stderr.includes("usage: parks check")
) {
  throw new Error(
    `parks CLI entry failed its usage check:\n${cliResult.stdout}${cliResult.stderr}`
  );
}

const invalidResults = await Promise.all(
  ["private", "internal/choice-target"].map(async (target) => {
    let code;
    try {
      await import(`@outfitter/parks/${target}`);
    } catch (error) {
      code = error?.code;
    }
    return { target, code };
  })
);
for (const { target, code } of invalidResults) {
  if (code !== "ERR_PACKAGE_PATH_NOT_EXPORTED") {
    throw new Error(`${target} failed with ${code ?? "no error"}`);
  }
}

console.log(
  `exports ok (${runtime.length} runtime, ${typeOnly.length} type-only, ${styles.length + themes.length} CSS, CLI and package metadata)`
);
