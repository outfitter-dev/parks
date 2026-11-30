import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { checkSource } from "../packages/parks/src/rules/source";

// Registry items are copy-in blocks built on @outfitter/parks. They depend on
// the package for components and tokens instead of carrying copies, so a
// block copied into an app still follows the theme.
const repo = path.join(import.meta.dirname, "..");
const registry: {
  items: {
    name: string;
    dependencies?: string[];
    cssVars?: unknown;
    css?: unknown;
    files: { path: string; type: string }[];
  }[];
} = JSON.parse(readFileSync(path.join(repo, "registry.json"), "utf8"));

const PARKS = "@outfitter/parks";
type Version = [number, number, number];

function parse(version: string): Version {
  const [major = 0, minor = 0, patch = 0] = version.split(".").map(Number);
  return [major, minor, patch];
}

// The version the changesets in this checkout will publish.
function nextRelease(): Version {
  const [major, minor, patch] = parse(
    JSON.parse(
      readFileSync(path.join(repo, "packages/parks/package.json"), "utf8")
    ).version
  );
  const bumps = new Set(
    readdirSync(path.join(repo, ".changeset"))
      .filter((name) => name.endsWith(".md") && name !== "README.md")
      .map((name) => readFileSync(path.join(repo, ".changeset", name), "utf8"))
      .map((text) => /^"@outfitter\/parks": (\w+)$/mu.exec(text)?.[1])
  );
  if (bumps.has("major")) {
    return [major + 1, 0, 0];
  }
  if (bumps.has("minor")) {
    return [major, minor + 1, 0];
  }
  return bumps.has("patch") ? [major, minor, patch + 1] : [major, minor, patch];
}

describe("registry", () => {
  it("has items", () => {
    expect(registry.items.length).toBeGreaterThan(0);
  });

  for (const item of registry.items) {
    describe(item.name, () => {
      it("depends on @outfitter/parks and carries no tokens of its own", () => {
        const parks = (item.dependencies ?? []).filter(
          (dependency) =>
            dependency === PARKS || dependency.startsWith(`${PARKS}@`)
        );
        expect(parks).toHaveLength(1);
        expect(item.cssVars).toBeUndefined();
        expect(item.css).toBeUndefined();
      });

      // The site deploys from main before npm has the release, and `shadcn
      // add` installs whatever the dependency allows. A block that needs
      // newer components names its first release, so an install fails
      // until that release exists rather than copying a block that cannot load.
      it("names a first Parks release no later than the next one", () => {
        const floor = (item.dependencies ?? [])
          .find((dependency) => dependency.startsWith(`${PARKS}@`))
          ?.slice(PARKS.length + 1);
        if (floor === undefined) {
          return;
        }
        expect(floor).toMatch(/^>=\d+\.\d+\.\d+$/u);
        const first = parse(floor.slice(2));
        const next = nextRelease();
        const gap = first.map((part, index) => part - (next[index] ?? 0));
        expect(gap.find((part) => part !== 0) ?? 0).toBeLessThanOrEqual(0);
      });

      for (const file of item.files) {
        const text = readFileSync(path.join(repo, file.path), "utf8");

        it(`${file.path} lives under apps/showcase/registry`, () => {
          expect(file.path.startsWith("apps/showcase/registry/")).toBe(true);
        });

        it(`${file.path} imports Parks from the package, not copies`, () => {
          const specifiers = Array.from(
            text.matchAll(/from\s+["']([^"']+)["']/gu),
            (match) => match[1] ?? ""
          );
          // A relative import may only reach another file of the same item,
          // which the CLI installs beside it.
          const siblings = new Set(item.files.map((other) => other.path));
          for (const specifier of specifiers) {
            expect(specifier.startsWith("#"), specifier).toBe(false);
            if (specifier.startsWith(".")) {
              const target = `${path.join(path.dirname(file.path), specifier)}.tsx`;
              expect(siblings.has(target), specifier).toBe(true);
            }
          }
        });

        it(`${file.path} passes the Parks source rules`, () => {
          expect(checkSource(text)).toEqual([]);
        });
      }
    });
  }
});
