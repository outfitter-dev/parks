import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

it("can compare older package sources that lack internal helpers", () => {
  const older = mkdtempSync(path.join(tmpdir(), "parks-catalog-"));
  try {
    for (const [file, content] of Object.entries({
      "src/styles/globals.css": "@theme inline { --color-brand: red; }",
      "src/themes/outfitter.css": "",
      "src/components/badge.tsx":
        'import { label } from "#lib/text"; export const badge = label;',
      "src/lib/text.ts": 'export const label = "text-brand";',
    })) {
      const target = path.join(older, file);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
    expect(inspect(loadParks(older), "badge")?.roles).toContain(
      "--color-brand"
    );
  } finally {
    rmSync(older, { recursive: true, force: true });
  }
});

describe("parks inspect", () => {
  it("describes Button from its source", () => {
    const button = inspect(parks, "button");
    expect(button?.import).toBe("@outfitter/parks/components/button");
    expect(button?.exports).toContain("buttonVariants");
    expect(button?.composes.primitives).toContain("button");
    expect(button?.variants.variant).toContain("solid");
    expect(button?.roles).toContain("--color-button-solid");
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
  it("attributes shared segment styles without changing component inheritance", () => {
    const result = why(parks, "focus-ring", {});
    expect(result?.components).toEqual(
      expect.arrayContaining(["tabs", "toggle-group", "checkbox", "switch"])
    );
    expect(result?.inherited).toContainEqual({
      name: "toggle",
      through: "button",
    });
    expect(inspect(parks, "Tabs")?.utilities).toContain("control-sm");
  });

  it("traces a class to the theme seeds", () => {
    const result = why(parks, "bg-button-solid", { tone: "brand" });
    expect(result?.token).toBe("--color-button-solid");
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

  it("reads utilities from the stylesheets globals.css imports", () => {
    for (const name of ["shimmer", "scroll-fade-x", "no-scrollbar"]) {
      expect(parks.graph.utilities.has(name)).toBe(true);
    }
  });

  it("lists its stylesheets with the theme last", () => {
    const names = parks.sources.map((source) => source.name);
    expect(names).toContain("src/styles/shadcn-utilities.css");
    expect(names.at(-1)).toBe("src/themes/outfitter.css");
    expect(parks.sources.at(-1)?.theme).toBe(true);
  });

  it("keeps nested @apply inside its utility", () => {
    expect(parks.graph.utilities.get("invalid-ring")?.applies).toContain(
      "ring-invalid-focus-ring"
    );
    expect(parks.graph.utilities.has("card-header-layout")).toBe(true);
  });

  it("separates components that inherit a change", () => {
    const result = why(parks, "--color-brand-500", {});
    const inherited = result?.inherited ?? [];
    expect(inherited.every((entry) => entry.through.length > 0)).toBe(true);
    for (const entry of inherited) {
      expect(result?.components).not.toContain(entry.name);
    }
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

  it("accepts single-word custom properties", () => {
    for (const query of ["--brand", "--radius"]) {
      const result = run("why", query, "--json");
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout).token).toBe(query);
    }
  });

  it("rejects an unknown flag outside why", () => {
    expect(run("inspect", "button", "--jsn").status).toBe(2);
    expect(run("search", "button", "--jsn").status).toBe(2);
  });

  it("rejects a malformed flag", () => {
    expect(run("why", "-x").status).not.toBe(0);
    expect(run("why", "--mode", "dusk", "--brand").status).not.toBe(0);
  });

  it("fails with the component list for an unknown name", () => {
    const result = run("inspect", "nope");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("button");
  });
});
