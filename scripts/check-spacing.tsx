/**
 * Measures rendered buttons and badges against the optical spacing model
 * (docs/ui.md, "Optical spacing"). Each specimen renders through the real
 * components and theme CSS in Chromium, and the checks read the geometry
 * back from the browser, so they hold whatever the class strings say. Needs
 * Chromium for playwright-core
 * (`bunx playwright-core install chromium-headless-shell`).
 *
 *   bun scripts/check-spacing.tsx
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";

import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";

import { Badge } from "../packages/parks/src/components/badge";
import { Button } from "../packages/parks/src/components/button";

const repo = path.join(import.meta.dirname, "..");
const pkg = path.join(repo, "packages/parks");
const work = mkdtempSync(path.join(tmpdir(), "parks-spacing-"));

const buttonSizes = ["xs", "sm", "default", "lg"] as const;
const iconSizes = {
  xs: "icon-xs",
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
} as const;
/** Glyph size per button size. */
const glyphs = { xs: 16, sm: 16, default: 20, lg: 24 } as const;
const badgeSizes = ["xs", "sm", "default", "lg"] as const;
const badgeHeights = { xs: 16, sm: 20, default: 20, lg: 24 } as const;
const dotGaps = { xs: 4, sm: 6, default: 6, lg: 8 } as const;
const shapes = ["pill", "rect"] as const;
const densities = { default: 1, compact: 0.6 } as const;

/** A stand-in glyph: the checks measure its box, not its drawing. */
function Glyph(props: { "data-icon"?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <rect width="24" height="24" />
    </svg>
  );
}
const PenIcon = Glyph;
const CheckCircleIcon = Glyph;

function specimen(id: string, node: React.ReactNode) {
  return `<div class="p-4" data-case="${id}">${renderToStaticMarkup(node)}</div>`;
}

const cases: string[] = [];
for (const shape of shapes) {
  for (const size of buttonSizes) {
    for (const density of ["default", "compact"] as const) {
      cases.push(
        specimen(
          `button text ${shape} ${size} ${density}`,
          <Button shape={shape} size={size} density={density}>
            Deploy
          </Button>
        )
      );
    }
    cases.push(
      specimen(
        `button lead ${shape} ${size}`,
        <Button shape={shape} size={size} variant="outline">
          <PenIcon data-icon="inline-start" />
          Edit
        </Button>
      ),
      specimen(
        `button icon ${shape} ${size}`,
        <Button shape={shape} size={iconSizes[size]} aria-label="Edit">
          <PenIcon />
        </Button>
      )
    );
  }
  for (const size of badgeSizes) {
    cases.push(
      specimen(
        `badge text ${shape} ${size}`,
        <Badge shape={shape} size={size}>
          Yosemite
        </Badge>
      ),
      specimen(
        `badge dot ${shape} ${size}`,
        <Badge shape={shape} size={size} dot>
          Passing
        </Badge>
      ),
      specimen(
        `badge icon ${shape} ${size}`,
        <Badge shape={shape} size={size} icon={<CheckCircleIcon />}>
          Verified
        </Badge>
      ),
      specimen(
        `badge dismiss ${shape} ${size}`,
        <Badge shape={shape} size={size} onDismiss={() => null}>
          Denali
        </Badge>
      )
    );
  }
}

const markup = cases.join("\n");
const fixture = path.join(work, "fixture.html");
writeFileSync(fixture, markup);
const input = path.join(work, "input.css");
const output = path.join(work, "output.css");
writeFileSync(
  input,
  `@import "${path.join(pkg, "src/styles/globals.css")}";\n@source "${fixture}";\n`
);
const compiled = spawnSync(
  "bunx",
  ["@tailwindcss/cli", "-i", input, "-o", output],
  { cwd: repo, stdio: "inherit" }
);
if (compiled.status !== 0) {
  process.exit(1);
}

type Box = { left: number; right: number; top: number; bottom: number };
type Measured = {
  id: string;
  height: number;
  outer: Box;
  /** Corner cut at the start end, in px: k × r² / (h / 2). */
  cut: number;
  cap: number;
  text: Box | null;
  marks: Box[];
};

// PARKS_CHROMIUM points at a Chromium already on the machine.
const browser = await chromium.launch(
  process.env.PARKS_CHROMIUM
    ? { executablePath: process.env.PARKS_CHROMIUM }
    : {}
);
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
await page.setContent(
  `<!doctype html><html><head><style>${readFileSync(output, "utf8")}</style></head><body class="bg-background text-foreground">${markup}</body></html>`
);
await page.evaluate(() => document.fonts.ready);
const measured: Measured[] = await page.evaluate(() => {
  const superellipse = CSS.supports("corner-shape", "superellipse(2)");
  const box = (rect: DOMRect) => ({
    left: rect.left,
    right: rect.right,
    top: rect.top,
    bottom: rect.bottom,
  });
  return [...document.querySelectorAll<HTMLElement>("[data-case]")].map(
    (wrapper) => {
      const element = wrapper.firstElementChild;
      if (!(element instanceof HTMLElement)) {
        throw new TypeError(`${wrapper.dataset.case}: nothing rendered`);
      }
      const style = getComputedStyle(element);
      const outer = element.getBoundingClientRect();
      const height = outer.height;
      const drawn = Math.min(
        Number.parseFloat(style.borderTopLeftRadius),
        height / 2
      );
      // The area a corner of drawn radius r cuts away is k × r²: 1 - π/4
      // for a round corner, 0.0729 for superellipse(2).
      const shape = style.getPropertyValue("corner-top-left-shape");
      // Chromium serialises `round` as superellipse(1).
      const exponent = /superellipse\(([\d.]+)\)/u.exec(shape)?.[1];
      const k = superellipse && exponent === "2" ? 0.0729 : 1 - Math.PI / 4;
      const probe = document.createElement("span");
      probe.style.cssText =
        "position:absolute;display:block;height:1cap;width:0;visibility:hidden";
      element.append(probe);
      const cap = probe.getBoundingClientRect().height;
      probe.remove();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let text: ReturnType<typeof box> | null = null;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.textContent?.trim()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          text = box(range.getBoundingClientRect());
          break;
        }
      }
      // Leading and trailing marks in order: a dot, an icon's box, a bare
      // glyph, or the remove button's box.
      const marks = [
        ...element.querySelectorAll(
          "[data-slot=badge-dot], [data-slot=badge-icon], [data-slot=badge-dismiss], svg"
        ),
      ]
        .filter((mark) => !mark.parentElement?.closest("[data-slot^=badge-]"))
        .map((mark) => box(mark.getBoundingClientRect()));
      return {
        id: wrapper.dataset.case ?? "",
        height,
        outer: box(outer),
        cut: (k * drawn * drawn) / (height / 2),
        cap,
        text,
        marks,
      };
    }
  );
});
await browser.close();

const failures: string[] = [];
function expectNear(
  id: string,
  what: string,
  got: number,
  want: number,
  tolerance: number
) {
  if (Math.abs(got - want) > tolerance) {
    failures.push(
      `${id}: ${what} is ${got.toFixed(2)}px, want ${want.toFixed(2)}px (±${tolerance})`
    );
  }
}

for (const item of measured) {
  const [kind, content, , size, density] = item.id.split(" ");
  const { outer, height, cut, cap, text, marks } = item;
  const t = (height - cap) / 2;
  const first = marks[0];
  const textSpace = text ? text.left - outer.left : 0;
  if (kind === "button") {
    const glyph = glyphs[size as keyof typeof glyphs];
    if (content === "text" && text) {
      const d = densities[density as keyof typeof densities];
      // Text ink starts a little inside its box; a button allows 1px for that.
      expectNear(
        item.id,
        "optical end space (pad - cut)",
        textSpace - cut,
        d * t,
        1
      );
      expectNear(
        item.id,
        "end balance",
        textSpace,
        outer.right - text.right,
        0.5
      );
    } else if (first) {
      const inset = (height - glyph) / 2;
      expectNear(item.id, "glyph size", first.right - first.left, glyph, 0.5);
      expectNear(
        item.id,
        "glyph start inset",
        first.left - outer.left,
        inset,
        0.75
      );
      expectNear(
        item.id,
        "glyph top inset",
        first.top - outer.top,
        inset,
        0.75
      );
      if (content === "lead" && text) {
        expectNear(item.id, "glyph gap", text.left - first.right, inset, 1);
      }
    }
  } else {
    expectNear(
      item.id,
      "height",
      height,
      badgeHeights[size as keyof typeof badgeHeights],
      0.01
    );
    if (content === "text" && text) {
      expectNear(
        item.id,
        "optical end space (pad - cut)",
        textSpace - cut,
        t,
        1
      );
    }
    if (content === "dot" && first && text) {
      expectNear(
        item.id,
        "dot gap",
        text.left - first.right,
        dotGaps[size as keyof typeof dotGaps],
        0.5
      );
    }
    if (content === "icon" && first && text) {
      const inset = (height - (first.right - first.left)) / 2;
      expectNear(
        item.id,
        "icon start inset",
        first.left - outer.left,
        inset,
        0.75
      );
      expectNear(item.id, "icon gap", text.left - first.right, inset, 1);
    }
    if (content === "dismiss" && first && text) {
      const inset = (height - (first.right - first.left)) / 2;
      expectNear(
        item.id,
        "remove end inset",
        outer.right - first.right,
        inset,
        0.75
      );
      expectNear(
        item.id,
        "remove top inset",
        first.top - outer.top,
        inset,
        0.75
      );
      expectNear(item.id, "remove gap", first.left - text.right, inset, 1);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} spacing check(s) failed.`);
  process.exit(1);
}
console.log(`Spacing: ${measured.length} specimens match the optical model.`);
