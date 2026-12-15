import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  classUse,
  componentsAffectedBy,
  componentsInheriting,
  readCatalog,
  splitVariants,
} from "../packages/parks/src/rules/catalog";
import {
  definitionFor,
  dependentsOf,
  parseTokenGraph,
  seedsOf,
  traceToken,
} from "../packages/parks/src/rules/tokens";

const fixture = parseTokenGraph([
  {
    name: "base.css",
    text: `
      /* a comment; with { braces } */
      :root {
        --seed: red;
        --role: color-mix(in oklch, var(--seed) 50%, var(--missing, white));
      }
      :root, .light, .dark {
        --surface: light-dark(var(--role), black);
      }
      .dark { --surface: var(--seed); }
      [data-tone="brand"] { --tone: var(--role); }
      [data-tone="info"] { --tone: blue; }
      :root { --a: var(--b); --b: var(--a); }
      @theme inline { --color-tone: var(--tone); --color-surface: var(--surface); }
      @utility pick { @apply bg-tone text-surface; --pick: var(--seed); }
    `,
  },
  { name: "theme.css", text: ":root { --seed: green; }", theme: true },
]);

describe("token graph", () => {
  it("reads declarations with their scope, refs and line", () => {
    const role = definitionFor(fixture, "--role");
    expect(role?.refs).toEqual(["--seed", "--missing"]);
    expect(role?.scope).toBe(":root");
    expect(role?.line).toBe(5);
    expect(role?.value).toBe(
      "color-mix(in oklch, var(--seed) 50%, var(--missing, white))"
    );
  });

  it("marks what a theme sets as seeds, and the theme value wins", () => {
    expect([...fixture.seeds]).toEqual(["--seed"]);
    expect(definitionFor(fixture, "--seed")?.value).toBe("green");
  });

  it("chooses the definition for the mode and tone", () => {
    expect(definitionFor(fixture, "--surface", { mode: "light" })?.value).toBe(
      "light-dark(var(--role), black)"
    );
    expect(definitionFor(fixture, "--surface", { mode: "dark" })?.value).toBe(
      "var(--seed)"
    );
    expect(definitionFor(fixture, "--tone", { tone: "brand" })?.value).toBe(
      "var(--role)"
    );
    expect(definitionFor(fixture, "--tone", { tone: "info" })?.value).toBe(
      "blue"
    );
    expect(definitionFor(fixture, "--tone")).toBeUndefined();
  });

  it("traces back to seeds and marks unknown properties", () => {
    const trace = traceToken(fixture, "--color-tone", { tone: "brand" });
    expect(seedsOf(trace)).toEqual(["--seed"]);
    const role = trace.refs[0]?.refs[0];
    expect(role?.name).toBe("--role");
    expect(role?.refs.map((ref) => ref.name)).toEqual(["--seed", "--missing"]);
    expect(role?.refs[1]?.definition).toBeUndefined();
  });

  it("stops at cycles", () => {
    const trace = traceToken(fixture, "--a");
    expect(trace.refs[0]?.refs[0]).toMatchObject({ name: "--a", cycle: true });
  });

  it("finds everything that reads a property", () => {
    expect(dependentsOf(fixture, "--seed")).toEqual([
      "--color-surface",
      "--color-tone",
      "--role",
      "--surface",
      "--tone",
    ]);
  });

  it("keeps utilities out of the definitions", () => {
    expect(fixture.utilities.get("pick")).toMatchObject({
      applies: ["bg-tone", "text-surface"],
      refs: ["--pick", "--seed"],
    });
    expect(fixture.definitions.has("--pick")).toBe(false);
  });
});

describe("nested utility rules", () => {
  const nested = parseTokenGraph([
    {
      name: "nested.css",
      text: `
        @utility ring-only {
          @apply ring-3;
          &:focus-visible { @apply text-surface; --edge: var(--seed); }
        }
        @utility layout-only {
          &:has(> .title) { margin: var(--gap); }
        }
      `,
    },
  ]);

  it("gives nested rules to the utility that encloses them", () => {
    const ring = nested.utilities.get("ring-only");
    expect(ring?.applies).toEqual(["ring-3", "text-surface"]);
    expect(ring?.refs).toEqual(expect.arrayContaining(["--edge", "--seed"]));
  });

  it("skips keyframe stops and keeps functional utility names", () => {
    const graph = parseTokenGraph([
      {
        name: "motion.css",
        text: `
          @keyframes sweep { from { --edge: 0; } to { --edge: 1; } }
          @utility fade-* { --fade: --value(integer); }
        `,
      },
    ]);
    expect(graph.definitions.has("--edge")).toBe(false);
    expect(graph.utilities.has("fade-*")).toBe(true);
    expect(classUse("hover:fade-4", graph)?.utility).toBe("fade-*");
  });

  it("records a utility that has only nested rules", () => {
    expect(nested.utilities.get("layout-only")?.refs).toContain("--gap");
  });
});

describe("component map", () => {
  it("reads only the imported helper values, including their local and shared dependencies", () => {
    const [entry] = readCatalog(
      [
        {
          path: "src/components/menu.tsx",
          text: `
        import type { Size } from "#lib/size";
        import { row as item, type Row } from '#lib/row';
        export const menu = item;
      `,
        },
      ],
      fixture,
      [
        {
          path: "src/lib/row.ts",
          text: `
          import { base as shared } from "#lib/base";
          const local = "hover:text-surface";
          export const row = [shared, local].join(" ");
          export const other = "focus:pick";
        `,
        },
        { path: "src/lib/base.ts", text: 'export const base = "bg-tone";' },
        { path: "src/lib/size.ts", text: 'export const Size = "pick";' },
      ]
    );
    expect(entry?.classes.map((use) => use.className).toSorted()).toEqual([
      "bg-tone",
      "hover:text-surface",
    ]);
    expect(entry?.helpers).toEqual(["row"]);
    expect(entry?.roles).toEqual(["--color-surface", "--color-tone"]);
  });

  it("splits variants without breaking brackets", () => {
    expect(splitVariants("data-[a=b:c]:hover:bg-tone")).toEqual({
      states: ["data-[a=b:c]", "hover"],
      base: "bg-tone",
    });
  });

  it("resolves roles and utilities from classes", () => {
    expect(classUse("hover:bg-tone/50", fixture)).toMatchObject({
      states: ["hover"],
      token: "--color-tone",
    });
    expect(classUse("focus-visible:pick", fixture)?.utility).toBe("pick");
    expect(classUse("bg-red-500", fixture)).toBeUndefined();
  });

  it("reads exports, imports, variants and roles", () => {
    const [entry] = readCatalog(
      [
        {
          path: "src/components/chip.tsx",
          text: `
            import { Button } from "@ui-sdk/react/button";
            import { cn } from "#lib/utils";
            import { Badge } from "#components/badge";
            import type { CardProps } from "#components/card";
            import { type DialogProps } from "#components/dialog";
            import { Mark } from '#components/mark';
            const chip = cva("pick", {
              variants: {
                tone: { brand: "bg-tone", plain: "text-surface" },
                "size": { sm: "", lg: "" },
              },
            });
            function Chip() { return null; }
            export { Chip, chip as chipVariants };
          `,
        },
      ],
      fixture
    );
    expect(entry).toMatchObject({
      name: "chip",
      exports: ["Chip", "chipVariants"],
      components: ["badge", "mark"],
      helpers: ["utils"],
      primitives: ["button"],
      variants: { tone: ["brand", "plain"], size: ["sm", "lg"] },
      roles: ["--color-surface", "--color-tone"],
      utilities: ["pick"],
    });
  });
});

describe("shipped tokens and components", () => {
  const read = (path: string) =>
    readFileSync(`packages/parks/src/${path}`, "utf8");
  const graph = parseTokenGraph([
    { name: "palette.css", text: read("styles/palette.css") },
    { name: "globals.css", text: read("styles/globals.css") },
    { name: "outfitter.css", text: read("themes/outfitter.css"), theme: true },
  ]);
  const catalog = readCatalog(
    readdirSync("packages/parks/src/components").map((file) => ({
      path: `src/components/${file}`,
      text: read(`components/${file}`),
    })),
    graph
  );

  it("traces a brand solid fill to the brand seeds", () => {
    const trace = traceToken(graph, "--color-tone", {
      mode: "light",
      tone: "brand",
    });
    expect(trace.refs[0]?.definition?.scope).toBe('[data-tone="brand"]');
    expect(seedsOf(trace).toSorted()).toEqual([
      "--color-brand-500",
      "--color-brand-600",
    ]);
  });

  it("maps Button and the choice controls", () => {
    const button = catalog.find((entry) => entry.name === "button");
    expect(button?.variants["variant"]).toContain("solid");
    expect(button?.roles).toEqual(
      expect.arrayContaining([
        "--color-button-solid",
        "--color-button-solid-ink",
        "--color-button-solid-hover",
      ])
    );
    const checkbox = catalog.find((entry) => entry.name === "checkbox");
    expect(checkbox?.utilities).toContain("choice-on");
    expect(checkbox?.roles).toContain("--color-selection");
  });

  it("finds the components a seed moves", () => {
    const moved = componentsAffectedBy(catalog, graph, "--border-strength").map(
      (entry) => entry.name
    );
    expect(moved).toEqual(expect.arrayContaining(["checkbox", "input"]));
  });

  it("counts a utility that reads a property directly", () => {
    const moved = componentsAffectedBy(catalog, graph, "--radius").map(
      (entry) => entry.name
    );
    expect(moved).toContain("card");
  });

  it("follows composed controls and ignores type imports", () => {
    const direct = componentsAffectedBy(catalog, graph, "--color-tone");
    const inherited = componentsInheriting(catalog, direct);
    const names = new Set(direct.map((entry) => entry.name));
    for (const entry of inherited) {
      expect(names.has(entry.name)).toBe(false);
      expect(
        catalog.find((item) => item.name === entry.name)?.components
      ).toContain(entry.through);
    }
    for (const entry of catalog) {
      expect(entry.components).not.toContain(entry.name);
    }
  });
});
