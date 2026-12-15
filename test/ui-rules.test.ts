import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  contrastPairs,
  contrastRatio,
} from "../packages/parks/src/rules/contrast";
import { findRepeatedClassGroups } from "../packages/parks/src/rules/repeated-classes";
import { checkSource } from "../packages/parks/src/rules/source";

const rulesIn = (text: string) =>
  checkSource(text).map((violation) => violation.rule);

describe("parks source rules", () => {
  it("accepts roles, the Tailwind scale and hairlines", () => {
    expect(
      rulesIn(
        `<div className="bg-card text-muted-foreground p-4 border-[1px] ring-tone-border" />`
      )
    ).toEqual([]);
  });

  it("flags opacity modifiers, dark: variants, literal and palette colours", () => {
    expect(rulesIn(`<div className="bg-foreground/10" />`)).toEqual([
      "colour-opacity",
    ]);
    expect(rulesIn(`<div className="dark:bg-card" />`)).toEqual([
      "dark-variant",
    ]);
    expect(rulesIn(`<div style={{ color: "#ff0000" }} />`)).toEqual([
      "literal-colour",
    ]);
    expect(rulesIn(`<div className="text-red-500" />`)).toEqual([
      "palette-colour",
    ]);
  });

  it("uses the selection role for checked and selected outlines", () => {
    expect(
      rulesIn(
        '<div className="has-data-checked:ring-brand data-selected:hover:border-primary data-[state=checked]:ring-primary" />'
      )
    ).toEqual(["selection-colour", "selection-colour", "selection-colour"]);
    expect(
      rulesIn(
        '<div className="data-checked:ring-selection aria-selected:border-selection focus-visible:focus-ring ring-brand" />'
      )
    ).toEqual([]);
  });

  it("follows selection states through named groups and explicit values", () => {
    expect(
      rulesIn(
        '<div className="group-data-checked/questionnaire-choice:border-primary data-[selected=true]:ring-brand aria-[pressed=true]:border-primary peer-data-checked/option:has-[:focus-visible]:border-b-primary data-indeterminate:border-primary data-pressed:border-primary data-[state=on]:inset-ring-primary data-[state=checked]:border-is-brand" />'
      )
    ).toHaveLength(8);
    expect(
      rulesIn(
        '<div className="group-data-checked/questionnaire-choice:border-selection group-data-checked/questionnaire-choice:choice-on data-checked:bg-selection data-checked:text-selection-foreground bg-primary data-checked:bg-brand-fill data-checked:border-primary-foreground not-data-checked:border-primary not-has-data-checked:ring-brand not-group-data-checked/choice:ring-brand data-[selected=true]:bg-accent" />'
      )
    ).toEqual([]);
  });

  it("flags a primary fill under a checked or selected state", () => {
    expect(
      rulesIn(
        '<div className="data-checked:bg-primary data-checked:text-primary-foreground group-data-checked/choice:bg-primary data-[state=on]:hover:bg-primary" />'
      )
    ).toEqual([
      "selection-colour",
      "selection-colour",
      "selection-colour",
      "selection-colour",
    ]);
  });

  it("flags a selected fill outside the shared ones", () => {
    expect(
      rulesIn(
        '<div className="data-selected:bg-muted group-data-[state=selected]/row:bg-secondary aria-pressed:hover:bg-card" />'
      )
    ).toEqual(["selected-fill", "selected-fill", "selected-fill"]);
    expect(
      rulesIn(
        '<div className="data-selected:bg-fill data-pressed:hover:bg-fill-strong data-checked:bg-selection data-[selected=true]:bg-accent aria-selected:bg-tab-active data-checked:bg-brand-fill aria-selected:bg-transparent not-data-checked:bg-muted bg-muted" />'
      )
    ).toEqual([]);
  });

  it("flags a hand-built focus indicator", () => {
    expect(
      rulesIn(
        '<a className="focus-visible:ring-3 focus-visible:ring-focus-ring focus-visible:border-ring focus-within:ring-2 has-[:focus-visible]:outline-2 group-focus-visible/row:outline-offset-2 focus:outline-ring focus-visible:ring focus-visible:outline" />'
      )
    ).toEqual(Array.from({ length: 9 }, () => "focus-indicator"));
    expect(
      rulesIn(
        '<a className="focus-visible:focus-ring focus-within:focus-ring-sm focus-visible:focus-outline focus-visible:ring-0 focus-visible:outline-none focus-visible:ring-invalid-ring focus-visible:after:border-ring ring-2 outline-ring" />'
      )
    ).toEqual([]);
  });

  it("allows text sizes with a line height", () => {
    expect(rulesIn(`<p className="text-xs/5" />`)).toEqual([]);
  });

  it("flags literal lengths beyond hairlines", () => {
    expect(rulesIn(`<div className="w-[13px]" />`)).toEqual(["literal-length"]);
  });

  it("flags an outline button with no solid partner", () => {
    expect(rulesIn(`<Button variant="outline">Edit</Button>`)).toEqual([
      "lone-outline-button",
    ]);
    expect(
      rulesIn(
        `<Button variant="outline">Cancel</Button>\n<Button>Save</Button>`
      )
    ).toEqual([]);
  });

  it("accepts only a solid or secondary partner for an outline button", () => {
    expect(
      rulesIn(
        `<Button variant="outline">Cancel</Button>\n<Button variant="tint">Delete</Button>`
      )
    ).toEqual(["lone-outline-button"]);
    expect(
      rulesIn(
        `<Button variant="outline">Cancel</Button>\n<Button variant="secondary">Keep</Button>`
      )
    ).toEqual([]);
  });

  it("accepts outline buttons inside a ButtonGroup, including nested groups", () => {
    expect(
      rulesIn(
        `<ButtonGroup aria-label="Quantity">
          <Button variant="outline">Minus</Button>
          <ButtonGroup><Button variant="outline">Count</Button></ButtonGroup>
          <Button variant="outline">Plus</Button>
        </ButtonGroup>`
      )
    ).toEqual([]);
  });

  it("keeps checking outline buttons outside a ButtonGroup", () => {
    expect(
      rulesIn(`<ButtonGroup /><Button variant="outline">Edit</Button>`)
    ).toEqual(["lone-outline-button"]);
    expect(
      checkSource(
        `<ButtonGroup title="Quantity > zero"><Button variant="outline">Minus</Button></ButtonGroup>
        <Button variant="outline">Edit</Button>`
      )
    ).toEqual([
      expect.objectContaining({ line: 2, match: '<Button variant="outline">' }),
    ]);
  });

  it("keeps later groups scoped after a group in a JSX-valued prop", () => {
    expect(
      checkSource(
        `<Button render={<ButtonGroup><span>Quantity</span></ButtonGroup>} variant="outline">Edit</Button>
        <ButtonGroup><Button variant="outline">Plus</Button></ButtonGroup>`
      )
    ).toEqual([
      expect.objectContaining({
        line: 1,
        match:
          '<Button render={<ButtonGroup><span>Quantity</span></ButtonGroup>} variant="outline">',
      }),
    ]);
  });

  it("ignores quoted group boundaries and contractions in JSX text", () => {
    expect(
      checkSource(`<><p title="Use <ButtonGroup> for controls">Don't group this.</p>
        <ButtonGroup><span title="</ButtonGroup>">Quantity</span><Button variant="outline">Plus</Button></ButtonGroup>
        <Button variant="outline">Edit</Button></>`)
    ).toEqual([
      expect.objectContaining({ line: 3, match: '<Button variant="outline">' }),
    ]);
  });

  it("balances nested handler blocks on inner groups", () => {
    expect(
      checkSource(`<ButtonGroup>
        <ButtonGroup onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); } }}>
          <Button variant="outline">Minus</Button>
        </ButtonGroup>
        <Button variant="outline">Plus</Button>
      </ButtonGroup>`)
    ).toEqual([]);
  });

  it("finds outline buttons with single quotes or a JSX render prop", () => {
    expect(rulesIn(`<Button variant='outline'>Edit</Button>`)).toEqual([
      "lone-outline-button",
    ]);
    expect(
      rulesIn(
        `<Button render={<a href="/x" />} variant="outline">Open</Button>`
      )
    ).toEqual(["lone-outline-button"]);
  });

  it("keeps text insets off lead and action slots", () => {
    expect(
      rulesIn(
        `<div data-slot="card-lead" className={cnState(headerLead, "ps-inset", className)} />`
      )
    ).toEqual(["inset-on-corner-slot"]);
    expect(rulesIn(`<CardAction className="pe-inset">x</CardAction>`)).toEqual([
      "inset-on-corner-slot",
    ]);
    expect(
      rulesIn(
        `<div data-slot="card-title" className={cnState(headerTitle, "px-inset")} />`
      )
    ).toEqual([]);
  });

  it("finds a corner inset in any attribute order or after a render prop", () => {
    expect(
      rulesIn(`<div className="ps-inset" data-slot="card-lead" />`)
    ).toEqual(["inset-on-corner-slot"]);
    expect(
      rulesIn(`<AlertDialogAction render={<Button />} className="pe-inset" />`)
    ).toEqual(["inset-on-corner-slot"]);
    expect(rulesIn(`<CardLead className="md:ps-inset" />`)).toEqual([
      "inset-on-corner-slot",
    ]);
  });

  it("allows insets that pad a corner slot's children or only mention it", () => {
    expect(
      rulesIn(
        `<CardAction className="*:px-inset"><span>Details</span></CardAction>`
      )
    ).toEqual([]);
    expect(rulesIn(`<CardLead className="[&>span]:ps-inset" />`)).toEqual([]);
    expect(
      rulesIn(`<CardLead title="no px-inset here" className="size-8" />`)
    ).toEqual([]);
  });

  it("reads a corner inset's parks-ignore on the class's own line", () => {
    expect(
      rulesIn(
        `<div\n  data-slot="card-lead"\n  // parks-ignore inset-on-corner-slot a text-only lead\n  className="ps-inset"\n/>`
      )
    ).toEqual([]);
  });

  it("flags emoji in UI copy while keeping typographic symbols, shortcuts, and non-UI data", () => {
    expect(rulesIn(`<h2>🚀 Fast setup</h2>`)).toEqual(["ui-emoji"]);
    expect(rulesIn(`<Button>✨ Generate</Button>`)).toEqual(["ui-emoji"]);
    expect(rulesIn(`<Input placeholder="🔍 Search" />`)).toEqual(["ui-emoji"]);
    expect(rulesIn(`<span>⚠️ Warning</span>`)).toEqual(["ui-emoji"]);
    expect(
      rulesIn(
        `const send = () => postReaction({ reaction: "👍" });\n<><Kbd>⌘</Kbd><Kbd>K</Kbd><span>✓ Saved · © 2026 — ◆</span></>`
      )
    ).toEqual([]);
    expect(rulesIn(`export const reaction = "👍";`)).toEqual([]);
  });

  it("flags decorative gradients while allowing flat colour roles and parks-ignore", () => {
    expect(
      rulesIn(
        `<div className="bg-linear-to-r bg-gradient-to-br bg-radial bg-conic" />`
      )
    ).toEqual([
      "decorative-gradient",
      "decorative-gradient",
      "decorative-gradient",
      "decorative-gradient",
    ]);
    expect(
      rulesIn(
        `<div className="bg-[linear-gradient(135deg,var(--brand),var(--primary))]" />`
      )
    ).toEqual(["decorative-gradient"]);
    expect(
      rulesIn(
        `// parks-ignore decorative-gradient: dot-matrix cover\n<div className="bg-[radial-gradient(currentColor_1px,transparent_1px)]" />`
      )
    ).toEqual([]);
    expect(
      rulesIn(`<div className="bg-card bg-panel-fill bg-tone-fill" />`)
    ).toEqual([]);
  });

  it("flags decorative numbered or slash eyebrow prefixes without flagging comments, URLs, or plain headings", () => {
    expect(rulesIn(`<p>01 // OVERVIEW</p>`)).toEqual(["tactical-eyebrow"]);
    expect(rulesIn(`<p>02 — CONFIGURATION</p>`)).toEqual(["tactical-eyebrow"]);
    expect(rulesIn(`<span>// SYSTEM STATUS</span>`)).toEqual([
      "tactical-eyebrow",
    ]);
    expect(
      rulesIn(`<SectionHeaderTitle>{"// 01 — OVERVIEW"}</SectionHeaderTitle>`)
    ).toEqual(["tactical-eyebrow"]);
    expect(
      rulesIn(
        `// SYSTEM STATUS\nconst title = <h2>Overview</h2>; // Replaces "01 // OVERVIEW"\n<><a href="https://EXAMPLE.COM">//cdn.example.com</a><p>Field report</p><time>2026-12-09</time></>`
      )
    ).toEqual([]);
  });

  it("flags live pulsing badges on settled states while allowing active in-flight work and non-live props", () => {
    expect(rulesIn(`<Badge tone="success" live>Synced</Badge>`)).toEqual([
      "steady-live-badge",
    ]);
    expect(rulesIn(`<Badge live={true}>Verified</Badge>`)).toEqual([
      "steady-live-badge",
    ]);
    expect(rulesIn(`<Badge live><span>Synced</span></Badge>`)).toEqual([
      "steady-live-badge",
    ]);
    expect(
      rulesIn(`<StatusDot tone="success" live label="System ready" />`)
    ).toEqual(["steady-live-badge"]);
    expect(
      rulesIn(
        `<><Badge live>Active <span>recording</span></Badge><Badge live>Active {status}</Badge><Badge title="Go live soon">Ready</Badge><Badge live = {false}>Synced</Badge><Badge live={isLive}>Synced</Badge><Badge tone="info" live>Deploying</Badge><Badge tone="success" live>Live</Badge><Badge tone="info" live>In progress</Badge><Badge tone="success" dot>Synced</Badge><StatusDot tone="success" live={false} label="Synced" /></>`
      )
    ).toEqual([]);
  });

  it("ignores fragment links and comments", () => {
    expect(
      rulesIn(`<a href="#add" className="text-foreground">Add</a>`)
    ).toEqual([]);
    expect(
      rulesIn(`// for example bg-red-500 or #fff\n<div className="bg-card" />`)
    ).toEqual([]);
  });

  it("flags other colour forms and units", () => {
    expect(rulesIn(`<div style={{ color: "red" }} />`)).toEqual([
      "literal-colour",
    ]);
    expect(rulesIn(`<div style={{ color: "oklab(0.5 0 0)" }} />`)).toEqual([
      "literal-colour",
    ]);
    expect(rulesIn(`<div className="via-red-500" />`)).toEqual([
      "palette-colour",
    ]);
    expect(rulesIn(`<div className="w-[14ch]" />`)).toEqual(["literal-length"]);
  });

  it("honours a parks-ignore comment on the line above", () => {
    expect(
      rulesIn(
        `// parks-ignore dark-variant: blend mode\n<div className="dark:mix-blend-lighten" />`
      )
    ).toEqual([]);
  });

  it("reads a URL in a string as code, not a comment", () => {
    expect(
      rulesIn(
        `<img src="https://example.com/a.png" className="dark:bg-black w-[13px]" />`
      )
    ).toEqual(["dark-variant", "palette-colour", "literal-length"]);
    expect(rulesIn(`<div /> // className="dark:bg-card"`)).toEqual([]);
  });

  it("reports the line of each finding", () => {
    expect(checkSource(`\n\n<div className="dark:bg-card" />`)[0]?.line).toBe(
      3
    );
  });
});

describe("contrast ratio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5);
    expect(contrastRatio([118, 118, 118], [255, 255, 255])).toBeCloseTo(
      4.54,
      2
    );
  });

  it("checks every normal-size role pair at 4.5:1", () => {
    expect(contrastPairs).toHaveLength(126);
    for (const surface of ["background", "card"]) {
      expect(contrastPairs).toContainEqual({
        text: "brand-strong",
        surface,
        minimum: 4.5,
      });
    }
    expect(contrastPairs.every(({ minimum }) => minimum === 4.5)).toBe(true);
    expect(contrastPairs).toContainEqual({
      text: "tone-strong",
      surface: "tone-fill-hover",
      base: "background",
      tone: "success",
      minimum: 4.5,
    });
    expect(contrastPairs).toContainEqual({
      text: "button-solid-ink",
      surface: "button-solid-hover",
      base: "card",
      tone: "success",
      blend: "screen",
      minimum: 4.5,
    });
  });
});

describe("repeated class groups", () => {
  it("normalizes class order, counts components, classifies groups, and ignores one-offs", () => {
    const files = [
      {
        file: "src/alpha.tsx",
        content: `
          export function AlphaPanel() {
            return (
              <div className="px-3 py-2 border rounded-md text-sm">
                <span className="text-muted-foreground text-xs font-medium">A</span>
                <p className="mt-1 tracking-tight text-lg">One-off</p>
              </div>
            );
          }
        `,
      },
      {
        file: "src/beta.tsx",
        content: `
          export const BetaPanel = () => (
            <section className={cn("text-sm rounded-md px-3 py-2 border", active && "bg-fill")}>
              <div className="rounded-md border px-3 py-2 text-sm">Second</div>
              <span className="font-medium text-xs text-muted-foreground">B</span>
              <span className="text-xs font-medium text-muted-foreground">C</span>
            </section>
          );
        `,
      },
    ];

    const findings = findRepeatedClassGroups(files);
    expect(findings).toHaveLength(2);

    const panel = findings.find(
      (item) => item.classList === "border px-3 py-2 rounded-md text-sm"
    );
    expect(panel).toMatchObject({
      rule: "repeated-class-group",
      count: 3,
      fileCount: 2,
      componentCount: 2,
      category: "mixed",
      tokenizable: false,
      impact: 30,
    });
    expect(panel?.locations).toEqual([
      { file: "src/alpha.tsx", line: 4, component: "AlphaPanel" },
      { file: "src/beta.tsx", line: 3, component: "BetaPanel" },
      { file: "src/beta.tsx", line: 4, component: "BetaPanel" },
    ]);

    const label = findings.find(
      (item) => item.classList === "font-medium text-muted-foreground text-xs"
    );
    expect(label).toMatchObject({
      count: 3,
      fileCount: 2,
      category: "mixed",
      tokenizable: false,
    });

    // Pure typography group is marked tokenizable.
    const typography = findRepeatedClassGroups(
      [
        {
          file: "a.tsx",
          content: `function A() { return <span className="text-xs font-medium uppercase" />; }`,
        },
        {
          file: "b.tsx",
          content: `function B() { return <><span className="uppercase font-medium text-xs" /><span className="font-medium uppercase text-xs" /></>; }`,
        },
      ],
      { minCount: 3, minFiles: 2 }
    );
    expect(typography[0]).toMatchObject({
      category: "typography",
      tokenizable: true,
      suggestedName: "typography-font-medium-text-xs-uppercase",
    });
  });

  it("honours configurable thresholds including maxClasses", () => {
    const big = "a-1 b-2 c-3 d-4 e-5 f-6 g-7";
    const files = [
      {
        file: "a.tsx",
        content: `function A() { return <div className="${big}" />; }`,
      },
      {
        file: "b.tsx",
        content: `function B() { return <><div className="${big}" /><div className="${big}" /></>; }`,
      },
    ];
    expect(findRepeatedClassGroups(files, { maxClasses: 6 })).toEqual([]);
    expect(findRepeatedClassGroups(files, { maxClasses: 7 })).toHaveLength(1);
    expect(findRepeatedClassGroups(files, { minCount: 4 })).toEqual([]);
  });

  it("produces deterministic output regardless of input file order", () => {
    const examplesDir = path.join(
      import.meta.dirname,
      "../apps/showcase/demos/examples"
    );
    const sources = readdirSync(examplesDir)
      .filter((name) => name.endsWith(".tsx"))
      .toSorted()
      .map((name) => {
        const full = path.join(examplesDir, name);
        return {
          file: `apps/showcase/demos/examples/${name}`,
          content: readFileSync(full, "utf8"),
        };
      });

    const forward = findRepeatedClassGroups(sources);
    const reversed = findRepeatedClassGroups([...sources].toReversed());
    expect(forward.length).toBeGreaterThan(0);
    expect(reversed).toEqual(forward);
    expect(
      forward.every((item) => item.count >= 3 && item.fileCount >= 2)
    ).toBe(true);
  });

  it("keeps numeric breakpoints, quoted selectors, and bracketed type hints intact", () => {
    const files = [
      {
        file: "a.tsx",
        content: `function A() {
          return (
            <>
              <div className="flex 2xl:grid" />
              <a className='[&[aria-current="page"]]:font-medium text-sm' />
              <div className="hover:bg-[color:var(--panel)] text-card-foreground" />
            </>
          );
        }`,
      },
      {
        file: "b.tsx",
        content: `function B() {
          return (
            <>
              <div className="2xl:grid flex" />
              <div className="flex 2xl:grid" />
              <a className='text-sm [&[aria-current="page"]]:font-medium' />
              <a className='text-sm [&[aria-current="page"]]:font-medium' />
              <div className="text-card-foreground hover:bg-[color:var(--panel)]" />
              <div className="hover:bg-[color:var(--panel)] text-card-foreground" />
            </>
          );
        }`,
      },
    ];

    const findings = findRepeatedClassGroups(files);
    expect(findings.map((item) => item.classList)).toContain("2xl:grid flex");
    expect(findings.map((item) => item.classList)).toContain(
      '[&[aria-current="page"]]:font-medium text-sm'
    );
    const colourGroup = findings.find(
      (item) =>
        item.classList === "hover:bg-[color:var(--panel)] text-card-foreground"
    );
    expect(colourGroup).toMatchObject({
      category: "colour",
      tokenizable: true,
    });
  });

  it("rejects malformed numeric thresholds in parks check", () => {
    const repo = path.join(import.meta.dirname, "..");
    const run = spawnSync(
      process.execPath,
      [
        path.join(repo, "packages/parks/src/rules/cli.ts"),
        "check",
        "--min-count",
        "2.5",
        path.join(repo, "apps/showcase/demos/examples"),
      ],
      { encoding: "utf8" }
    );
    expect(run.status).toBe(2);
    expect(run.stderr).toContain("--min-count expects a positive integer");
  });

  it("reports advisories in parks check --json without failing exit code", () => {
    const repo = path.join(import.meta.dirname, "..");
    const run = spawnSync(
      process.execPath,
      [
        path.join(repo, "packages/parks/src/rules/cli.ts"),
        "check",
        "--json",
        path.join(repo, "apps/showcase/demos/examples"),
      ],
      { encoding: "utf8" }
    );
    expect(run.status).toBe(0);
    const parsed: {
      files: number;
      problems: unknown[];
      advisories: { rule: string; locations: unknown[] }[];
      errors: string[];
    } = JSON.parse(run.stdout);
    expect(parsed.files).toBeGreaterThan(0);
    expect(parsed.problems).toEqual([]);
    expect(parsed.errors).toEqual([]);
    expect(parsed.advisories.length).toBeGreaterThan(0);
    expect(parsed.advisories[0]?.rule).toBe("repeated-class-group");
    expect(parsed.advisories[0]?.locations.length).toBeGreaterThanOrEqual(3);
  });

  it("fails an empty parks check scan with actionable text and JSON diagnostics", () => {
    const repo = path.join(import.meta.dirname, "..");
    const empty = path.join(repo, "test/consumer/lint");
    const cli = path.join(repo, "packages/parks/src/rules/cli.ts");
    const text = spawnSync(process.execPath, [cli, "check", empty], {
      encoding: "utf8",
    });
    expect(text.status).toBe(1);
    expect(text.stdout).toContain("parks check: 0 files checked");
    expect(text.stderr).toContain("No source files found");
    expect(text.stderr).toContain("Pass paths containing");

    const json = spawnSync(process.execPath, [cli, "check", "--json", empty], {
      encoding: "utf8",
    });
    expect(json.status).toBe(1);
    expect(JSON.parse(json.stdout)).toEqual({
      files: 0,
      problems: [],
      advisories: [],
      errors: [
        `No source files found in ${empty}. Pass paths containing .ts, .tsx, .js or .jsx files.`,
      ],
    });
  });
  it("reports missing explicit targets and still checks valid roots", () => {
    const repo = path.join(import.meta.dirname, "..");
    const cli = path.join(repo, "packages/parks/src/rules/cli.ts");
    const missing = path.join(repo, "test/missing-check-target");
    const valid = path.join(repo, "apps/showcase/demos/examples");
    for (const targets of [[missing], [missing, valid]]) {
      const text = spawnSync(process.execPath, [cli, "check", ...targets], {
        encoding: "utf8",
      });
      expect(text.status).toBe(1);
      expect(text.stderr).toContain(`Target does not exist: ${missing}`);
      expect(text.stderr).toContain("Check the path");
      expect(text.stderr).not.toContain("statSync");
      const json = spawnSync(
        process.execPath,
        [cli, "check", ...targets, "--json"],
        { encoding: "utf8" }
      );
      expect(json.status).toBe(1);
      expect(json.stderr).toBe("");
      const report: { files: number; errors: string[] } = JSON.parse(
        json.stdout
      );
      expect(report.errors).toContain(
        `Target does not exist: ${missing}. Check the path or pass an existing source file or directory.`
      );
      if (targets.length === 1) {
        expect(report.files).toBe(0);
      } else {
        expect(report.files).toBeGreaterThan(0);
      }
    }
  });
  it("preserves valid files, combined empty directories and omitted default roots", () => {
    const cli = path.join(
      import.meta.dirname,
      "../packages/parks/src/rules/cli.ts"
    );
    const work = mkdtempSync(path.join(tmpdir(), "parks-targets-"));
    try {
      mkdirSync(path.join(work, "src"));
      mkdirSync(path.join(work, "empty"));
      writeFileSync(
        path.join(work, "src/good.tsx"),
        '<div className="text-foreground" />'
      );
      for (const targets of [[], ["src/good.tsx"], ["empty", "src"]]) {
        const result = spawnSync(
          process.execPath,
          [cli, "check", "--json", ...targets],
          { cwd: work, encoding: "utf8" }
        );
        expect(result.status).toBe(0);
        expect(JSON.parse(result.stdout)).toMatchObject({
          files: 1,
          errors: [],
          problems: [],
        });
      }
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });
});
