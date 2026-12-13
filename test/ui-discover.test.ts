import { spawnSync } from "node:child_process";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  inspect,
  loadParks,
  search,
  summaryOf,
  why,
} from "../packages/parks/src/rules/discover";

const root = path.join(import.meta.dirname, "../packages/parks");
const parks = loadParks(root);

describe("parks inspect", () => {
  it("describes Button from its source", () => {
    const button = inspect(parks, "button");
    expect(button?.import).toBe("@outfitter/parks/components/button");
    expect(button?.exports).toContain("buttonVariants");
    expect(button?.composes.primitives).toContain("button");
    expect(button?.variants.variant).toContain("solid");
    expect(button?.roles).toContain("--color-tone");
    expect(button?.utilities).toContain("focus-ring");
    expect(button?.states).toContain("focus-visible");
    expect(button?.usedBy).toContain("dialog");
  });

  it("finds a component by an exported name", () => {
    expect(inspect(parks, "Checkbox")?.name).toBe("checkbox");
    expect(inspect(parks, "no such thing")).toBeNull();
  });
});

describe("parks why", () => {
  it("traces a class to the theme seeds", () => {
    const result = why(parks, "bg-tone", { tone: "brand" });
    expect(result?.token).toBe("--color-tone");
    expect(result?.seeds).toEqual(
      expect.arrayContaining(["--color-brand-500", "--color-brand-600"])
    );
    expect(result?.components).toContain("button");
  });

  it("lists what a seed reaches", () => {
    const result = why(parks, "--color-brand-500", {});
    expect(result?.seed).toBe(true);
    expect(result?.components.length).toBeGreaterThan(10);
  });

  it("returns null for an unknown query", () => {
    expect(why(parks, "--not-a-token", {})).toBeNull();
  });
});

describe("parks search", () => {
  it("ranks components for a task description", () => {
    const names = (query: string) =>
      search(parks, query).map((hit) => hit.name);
    expect(names("empty results").slice(0, 3)).toContain("empty");
    // Select has no comment of its own; a guide that names it lends it a score.
    expect(names("pick one option")).toContain("select");
  });
});

describe("summaryOf", () => {
  it("keeps a path with a dot inside the first sentence", () => {
    expect(summaryOf("/** Follows docs/ui.md here. Then more. */")).toBe(
      "Follows docs/ui.md here."
    );
  });
});

describe("the parks CLI", () => {
  const cli = path.join(root, "src/rules/cli.ts");
  const run = (...args: string[]) =>
    spawnSync("bun", [cli, ...args], { encoding: "utf8" });

  it("prints JSON for inspect", () => {
    const result = run("inspect", "badge", "--json");
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).name).toBe("badge");
  });

  it("treats a custom property as the query, not a flag", () => {
    const result = run("why", "--border-strength");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("--border-strength");
  });

  it("fails with the component list for an unknown name", () => {
    const result = run("inspect", "nope");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("button");
  });
});
