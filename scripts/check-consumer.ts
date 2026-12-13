/**
 * Packs @outfitter/parks, installs the tarball into a throwaway app outside
 * the workspace, and checks that the components render and the stylesheet
 * compiles with the default theme, a seed override and both colour modes.
 *
 *   bun scripts/check-consumer.ts
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repo = path.join(import.meta.dirname, "..");
const pkg = path.join(repo, "packages/parks");
const fixture = path.join(repo, "test/consumer");

function run(command: string, args: string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed in ${cwd}`);
  }
}

const work = mkdtempSync(path.join(tmpdir(), "parks-consumer-"));
run("bun", ["pm", "pack", "--destination", work], pkg);
const tarball = readdirSync(work).find((name) => name.endsWith(".tgz"));
if (!tarball) {
  throw new Error("bun pm pack wrote no tarball");
}

const app = path.join(work, "app");
cpSync(fixture, app, { recursive: true });
const root = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8"));
const versions = { ...root.devDependencies };
writeFileSync(
  path.join(app, "package.json"),
  JSON.stringify(
    {
      name: "parks-consumer",
      private: true,
      type: "module",
      dependencies: {
        "@outfitter/parks": `file:${path.join(work, tarball)}`,
        oxlint: versions.oxlint,
        react: versions.react,
        "react-dom": versions["react-dom"],
        tailwindcss: versions.tailwindcss,
        "@tailwindcss/cli": versions["@tailwindcss/cli"],
      },
    },
    null,
    2
  )
);
run("bun", ["install"], app);
run("node", ["render.mjs"], app);
run("node", ["check-exports.mjs"], app);

// Load the installed tarball through the public plugin export using Oxlint's
// own parser and diagnostic transport.
const lintFixtures = ["good", "layout", "native", "label"];
for (const name of lintFixtures) {
  cpSync(
    path.join(app, "lint", `${name}.tsx.txt`),
    path.join(app, "lint", `${name}.tsx`)
  );
}
run("bunx", ["oxlint", "--config", "lint/oxlint.json", "lint/good.tsx"], app);
for (const [name, rule] of [
  ["layout", "layout-only-classname"],
  ["native", "no-rebuilt-primitives"],
  ["label", "icon-button-label"],
]) {
  const result = spawnSync(
    "bunx",
    [
      "oxlint",
      "--config",
      "lint/oxlint.json",
      "--format",
      "json",
      `lint/${name}.tsx`,
    ],
    { cwd: app, encoding: "utf8" }
  );
  const report: { diagnostics: { code: string }[] } = JSON.parse(result.stdout);
  if (
    result.status !== 1 ||
    report.diagnostics.length !== 1 ||
    report.diagnostics[0]?.code !== `parks(${rule})`
  ) {
    throw new Error(
      `Parks plugin did not report ${rule}:\n${result.stdout}${result.stderr}`
    );
  }
}

// Install the built registry payloads against the tarball, not the published package.
const registry: {
  items: { name: string }[];
} = JSON.parse(readFileSync(path.join(repo, "registry.json"), "utf8"));
const builtRegistry = path.join(work, "registry");
run("bunx", ["shadcn", "build", "registry.json", "-o", builtRegistry], repo);
const showcase = JSON.parse(
  readFileSync(path.join(repo, "apps/showcase/package.json"), "utf8")
);
const parksDeps = JSON.parse(
  readFileSync(path.join(pkg, "package.json"), "utf8")
).dependencies;
const blockDeps = new Set<string>();
for (const { name } of registry.items) {
  const item: {
    dependencies?: string[];
    files: { content: string; target: string }[];
  } = JSON.parse(
    readFileSync(path.join(builtRegistry, `${name}.json`), "utf8")
  );
  for (const file of item.files) {
    mkdirSync(path.dirname(path.join(app, file.target)), { recursive: true });
    writeFileSync(path.join(app, file.target), file.content);
  }
  for (const dependency of item.dependencies ?? []) {
    // The package under test is the packed tarball, whatever release a block names.
    if (!/^@outfitter\/parks(?:@|$)/u.test(dependency)) {
      blockDeps.add(dependency);
    }
  }
}
const pinned = [...blockDeps].map(
  (name) => `${name}@${showcase.dependencies[name] ?? parksDeps[name]}`
);
if (pinned.length > 0) {
  run("bun", ["add", ...pinned], app);
}
run("bun", ["render-blocks.tsx"], app);
run("bunx", ["@tailwindcss/cli", "-i", "app.css", "-o", "out.css"], app);

const missingContrastPeer = spawnSync(
  "bunx",
  ["parks", "contrast", "out.css"],
  { cwd: app, encoding: "utf8" }
);
if (
  missingContrastPeer.status !== 2 ||
  !missingContrastPeer.stderr.includes("bun add -d playwright-core") ||
  !missingContrastPeer.stderr.includes(
    "bunx playwright-core install chromium-headless-shell"
  ) ||
  missingContrastPeer.stderr.includes("ERR_MODULE_NOT_FOUND")
) {
  throw new Error(
    `parks contrast did not explain its missing peer:\n${missingContrastPeer.stdout}${missingContrastPeer.stderr}`
  );
}
const missingContrastFile = spawnSync(
  "bunx",
  ["parks", "contrast", "missing.css"],
  { cwd: app, encoding: "utf8" }
);
if (
  missingContrastFile.status !== 1 ||
  !missingContrastFile.stderr.includes("ENOENT") ||
  missingContrastFile.stderr.includes("bun add -d playwright-core")
) {
  throw new Error(
    `parks contrast changed its missing-file failure:\n${missingContrastFile.stdout}${missingContrastFile.stderr}`
  );
}

// The discovery commands read the installed package's own source and guides.
const discovered = spawnSync(
  path.join(app, "node_modules/.bin/parks"),
  ["inspect", "button", "--json"],
  { cwd: app, encoding: "utf8" }
);
const button = discovered.status === 0 ? JSON.parse(discovered.stdout) : {};
if (
  button.import !== "@outfitter/parks/components/button" ||
  !Array.isArray(button.guides) ||
  button.guides.length === 0
) {
  throw new Error(
    `parks inspect did not read the installed package:\n${discovered.stdout}${discovered.stderr}`
  );
}
const traced = spawnSync(
  path.join(app, "node_modules/.bin/parks"),
  ["why", "bg-tone", "--tone", "brand"],
  { cwd: app, encoding: "utf8" }
);
if (traced.status !== 0 || !traced.stdout.includes("--color-brand-500")) {
  throw new Error(
    `parks why did not trace to the theme seeds:\n${traced.stdout}${traced.stderr}`
  );
}

// Exercise clean, empty and violating explicit paths through the packed CLI.
const clean = spawnSync("bunx", ["parks", "check", "src/good.tsx"], {
  cwd: app,
  encoding: "utf8",
});
if (
  clean.status !== 0 ||
  !clean.stdout.includes("1 file checked, no problems")
) {
  throw new Error(
    `parks check did not report the clean file count:\n${clean.stdout}${clean.stderr}`
  );
}
const empty = spawnSync("bunx", ["parks", "check", "--json", "app.css"], {
  cwd: app,
  encoding: "utf8",
});
const emptyReport: { files: number; errors: string[] } = JSON.parse(
  empty.stdout
);
if (
  empty.status !== 1 ||
  emptyReport.files !== 0 ||
  emptyReport.errors.length !== 1 ||
  !emptyReport.errors[0]?.includes("Pass paths containing")
) {
  throw new Error(
    `parks check did not fail the empty scan with guidance:\n${empty.stdout}${empty.stderr}`
  );
}
const nestedApp = path.join(app, "nested-default");
mkdirSync(path.join(nestedApp, "apps/web/src"), { recursive: true });
writeFileSync(
  path.join(nestedApp, "apps/web/src/demo.tsx"),
  'export const Demo = () => <p className="text-red-500">x</p>;\n'
);
const misplacedDefault = spawnSync(
  path.join(app, "node_modules/.bin/parks"),
  ["check"],
  { cwd: nestedApp, encoding: "utf8" }
);
if (
  misplacedDefault.status !== 1 ||
  !misplacedDefault.stdout.includes("0 files checked") ||
  !misplacedDefault.stderr.includes("parks check apps/web")
) {
  throw new Error(
    `parks check did not guide a misplaced default scan:\n${misplacedDefault.stdout}${misplacedDefault.stderr}`
  );
}
writeFileSync(
  path.join(app, "src/bad.tsx"),
  'export const Bad = () => <p className="bg-card dark:bg-black">x</p>;\n'
);
const bad = spawnSync("bunx", ["parks", "check", "src"], {
  cwd: app,
  encoding: "utf8",
});
if (
  bad.status !== 1 ||
  !bad.stdout.includes("dark-variant") ||
  !bad.stdout.includes("2 files checked, 2 problems")
) {
  throw new Error(
    `parks check did not flag a dark: override:\n${bad.stdout}${bad.stderr}`
  );
}

const css = readFileSync(path.join(app, "out.css"), "utf8");
const sdkLayer = css.indexOf("@layer ui-sdk");
const tailwindLayers = css.indexOf("@layer theme, base, components, utilities");
const checks: [string, boolean][] = [
  [
    "UI SDK layer before Tailwind",
    sdkLayer !== -1 && tailwindLayers > sdkLayer,
  ],
  ["default theme radius", css.includes("--radius: 13px")],
  ["seed override", css.includes("--neutral-hue: 250")],
  ["both colour modes", css.includes("light-dark(")],
  ["component classes from the package", css.includes("--button-r")],
];
const failed = checks.filter(([, ok]) => !ok).map(([name]) => name);
if (failed.length > 0) {
  throw new Error(`stylesheet check failed: ${failed.join(", ")}`);
}
console.log(`consumer ok (${work})`);
