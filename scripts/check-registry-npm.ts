import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repo = path.join(import.meta.dirname, "..");
const built = path.resolve(
  process.argv[2] ?? path.join(repo, "apps/showcase/out/r")
);
const publicNpm = "https://registry.npmjs.org/";
const shadcn = path.join(repo, "node_modules/.bin/shadcn");
const { items }: { items: { name: string }[] } = JSON.parse(
  readFileSync(path.join(built, "registry.json"), "utf8")
);
if (!Array.isArray(items) || items.length === 0) {
  throw new Error("The built registry must advertise at least one item.");
}

const { devDependencies }: { devDependencies: Record<string, string> } =
  JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8"));
const work = mkdtempSync(path.join(tmpdir(), "parks-registry-npm-"));

function run(command: string, args: string[], cwd: string) {
  const result = spawnSync(command, args, {
    cwd,
    // No registry overrides, workspace configuration, auth, or install scripts.
    env: {
      PATH: process.env.PATH,
      HOME: work,
      CI: "true",
      npm_config_audit: "false",
      npm_config_fund: "false",
      npm_config_fetch_retries: "1",
      npm_config_registry: publicNpm,
      npm_config_ignore_scripts: "true",
      npm_config_prefer_online: "true",
      npm_config_userconfig: path.join(work, "user.npmrc"),
      npm_config_globalconfig: path.join(work, "global.npmrc"),
    },
    stdio: "inherit",
    timeout: 60_000,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `${path.basename(command)} failed (${result.signal ?? result.status})`
    );
  }
}

function installItem(name: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(name)) {
    throw new Error("Invalid registry item name.");
  }
  const file = path.join(built, `${name}.json`);
  const payload: { name: string; files?: { target?: string }[] } = JSON.parse(
    readFileSync(file, "utf8")
  );
  if (payload.name !== name || !payload.files?.length) {
    throw new Error(
      "The generated item must match its index and contain files."
    );
  }

  const app = path.join(work, name);
  mkdirSync(app);
  const save = (fileName: string, value: unknown) =>
    writeFileSync(path.join(app, fileName), JSON.stringify(value));
  save("package.json", {
    name: "parks-registry-consumer",
    private: true,
    dependencies: {
      react: devDependencies.react,
      "react-dom": devDependencies["react-dom"],
      tailwindcss: devDependencies.tailwindcss,
    },
  });
  save("components.json", {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "nova",
    rsc: false,
    tsx: true,
    tailwind: {
      config: "",
      css: "app.css",
      baseColor: "neutral",
      cssVariables: true,
    },
    aliases: {
      components: "@/components",
      ui: "@/components/ui",
      utils: "@/lib/utils",
      lib: "@/lib",
      hooks: "@/hooks",
    },
  });
  save("tsconfig.json", {
    compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } },
  });
  writeFileSync(path.join(app, "app.css"), '@import "tailwindcss";\n');

  run("npm", ["install"], app);
  run(shadcn, ["add", "--yes", file], app);

  const lock: {
    packages: Record<
      string,
      { resolved?: string; integrity?: string; version?: string }
    >;
  } = JSON.parse(readFileSync(path.join(app, "package-lock.json"), "utf8"));
  const parks = lock.packages["node_modules/@outfitter/parks"];
  if (
    !parks?.version ||
    !existsSync(path.join(app, "node_modules/@outfitter/parks/package.json"))
  ) {
    throw new Error("The item did not install @outfitter/parks.");
  }
  for (const [dependency, entry] of Object.entries(lock.packages)) {
    if (
      dependency &&
      (!entry.resolved?.startsWith(publicNpm) || !entry.integrity)
    ) {
      throw new Error(`${dependency} did not resolve from public npm.`);
    }
  }
  for (const { target } of payload.files) {
    const output = target && path.resolve(app, target);
    if (
      !output ||
      !output.startsWith(`${app}${path.sep}`) ||
      !existsSync(output)
    ) {
      throw new Error(`shadcn did not write the advertised target: ${target}`);
    }
  }
  console.log(
    `PASS ${name}: @outfitter/parks@${parks.version} from public npm`
  );
}

const failures: string[] = [];
try {
  for (const { name } of items) {
    try {
      installItem(name);
    } catch (error) {
      failures.push(name);
      console.error(
        `FAIL ${name}: ${error instanceof Error ? error.message : error}`
      );
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (failures.length) {
  console.error(
    `Registry deployment blocked: ${failures.join(", ")} failed to install from public npm.`
  );
  process.exitCode = 1;
}
