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
import {
  Select,
  SelectTrigger,
  SelectValue,
} from "../packages/parks/src/components/select";
import { segmentItem, segmentTrack } from "../packages/parks/src/lib/segment";

const repo = path.join(import.meta.dirname, "..");
const pkg = path.join(repo, "packages/parks");
const work = mkdtempSync(path.join(tmpdir(), "parks-spacing-"));

/** --label-end-floor and --label-end-curve as the theme ships them. */
const themeEnds = { floor: 1.1, curve: 0.5 } as const;
/**
 * The same tokens moved, set on the root for one extra run, so the check
 * fails if the shared rule stops reading them.
 */
const movedEnds = { floor: 1.6, curve: 1 } as const;
type Ends = { readonly floor: number; readonly curve: number };

const buttonSizes = ["xs", "sm", "default", "lg", "xl"] as const;
type ButtonSize = (typeof buttonSizes)[number];
const iconSizes = {
  xs: "icon-xs",
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
  xl: "icon-xl",
} as const satisfies Record<ButtonSize, string>;
/** Glyph size per button size. */
const glyphs: Record<ButtonSize, number> = {
  xs: 14,
  sm: 16,
  default: 16,
  lg: 16,
  xl: 20,
};
/** Label size per control size. */
const labels: Record<ButtonSize, number> = {
  xs: 12,
  sm: 13,
  default: 14,
  lg: 14,
  xl: 14,
};
/** Control height per size; the Outfitter theme's --control-h is 32. */
const heights: Record<ButtonSize, number> = {
  xs: 24,
  sm: 28,
  default: 32,
  lg: 36,
  xl: 40,
};
/** A segment's inset inside its track, each side. */
const segmentInset = 3;
const badgeSizes = ["xs", "sm", "default", "lg"] as const;
type BadgeSize = (typeof badgeSizes)[number];
const badgeHeights: Record<BadgeSize, number> = {
  xs: 16,
  sm: 20,
  default: 20,
  lg: 24,
};
const dotGaps: Record<BadgeSize, number> = { xs: 4, sm: 6, default: 6, lg: 8 };
const shapes = ["pill", "rect"] as const;
type Shape = (typeof shapes)[number];
const densities = { default: 1, compact: 0.6 } as const;
/** Corner smoothing values to measure: round, the default, and steeper. */
const smoothings = [1, 2, 3, 4] as const;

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

/** What a specimen is, so each check knows what it must find and expect. */
type Spec =
  | {
      kind: "button-text";
      shape: Shape;
      size: ButtonSize;
      density: keyof typeof densities;
    }
  | {
      kind: "button-lead" | "button-trail" | "button-icon";
      shape: Shape;
      size: ButtonSize;
    }
  | { kind: "select" | "segment"; size: ButtonSize }
  | {
      kind: "badge-text" | "badge-dot" | "badge-icon" | "badge-dismiss";
      shape: Shape;
      size: BadgeSize;
    };

const specs = new Map<string, Spec>();
const cases: string[] = [];
function specimen(id: string, spec: Spec, node: React.ReactNode) {
  specs.set(id, spec);
  cases.push(
    `<div class="p-4" data-case="${id}">${renderToStaticMarkup(node)}</div>`
  );
}

for (const shape of shapes) {
  for (const size of buttonSizes) {
    for (const density of ["default", "compact"] as const) {
      specimen(
        `button text ${shape} ${size} ${density}`,
        { kind: "button-text", shape, size, density },
        <Button shape={shape} size={size} density={density}>
          Deploy
        </Button>
      );
    }
    specimen(
      `button lead ${shape} ${size}`,
      { kind: "button-lead", shape, size },
      <Button shape={shape} size={size} variant="outline">
        <PenIcon data-icon="inline-start" />
        Edit
      </Button>
    );
    specimen(
      `button trail ${shape} ${size}`,
      { kind: "button-trail", shape, size },
      <Button shape={shape} size={size} variant="outline">
        Next
        <PenIcon data-icon="inline-end" />
      </Button>
    );
    specimen(
      `button icon ${shape} ${size}`,
      { kind: "button-icon", shape, size },
      <Button shape={shape} size={iconSizes[size]} aria-label="Edit">
        <PenIcon />
      </Button>
    );
  }
  for (const size of badgeSizes) {
    specimen(
      `badge text ${shape} ${size}`,
      { kind: "badge-text", shape, size },
      <Badge shape={shape} size={size}>
        Yosemite
      </Badge>
    );
    specimen(
      `badge dot ${shape} ${size}`,
      { kind: "badge-dot", shape, size },
      <Badge shape={shape} size={size} dot>
        Passing
      </Badge>
    );
    specimen(
      `badge icon ${shape} ${size}`,
      { kind: "badge-icon", shape, size },
      <Badge shape={shape} size={size} icon={<CheckCircleIcon />}>
        Verified
      </Badge>
    );
    specimen(
      `badge dismiss ${shape} ${size}`,
      { kind: "badge-dismiss", shape, size },
      <Badge shape={shape} size={size} onDismiss={() => null}>
        Denali
      </Badge>
    );
  }
}

for (const size of buttonSizes) {
  specimen(
    `select ${size}`,
    { kind: "select", size },
    <Select>
      <SelectTrigger size={size} data-measure="">
        <SelectValue placeholder="Glacier" />
      </SelectTrigger>
    </Select>
  );
  specimen(
    `segment ${size}`,
    { kind: "segment", size },
    <div data-size={size} className={segmentTrack}>
      <button
        type="button"
        className={segmentItem}
        data-active=""
        data-measure=""
      >
        <PenIcon data-icon="inline-start" />
        Trails
      </button>
      <button type="button" className={segmentItem}>
        Camps
      </button>
    </div>
  );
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
  /** The corner's superellipse exponent, or null without corner-shape. */
  exponent: number | null;
  cap: number;
  fontSize: number;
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
  `<!doctype html><html><head><style>${readFileSync(output, "utf8")}</style><style>*, ::before, ::after { transition: none !important; }</style></head><body class="bg-background text-foreground">${markup}</body></html>`
);
await page.evaluate(() => document.fonts.ready);

/**
 * Measures every specimen with the root's corner smoothing set to K and the
 * label-end tokens set to ENDS.
 */
function measureAt(smoothing: number, ends: Ends) {
  return page.evaluate(
    ([k, floor, curve]) => {
      const root = document.documentElement.style;
      root.setProperty("--corner-smoothing", String(k));
      root.setProperty("--label-end-floor", String(floor));
      root.setProperty("--label-end-curve", String(curve));
      const superellipse = CSS.supports("corner-shape", "superellipse(2)");
      const box = (rect: DOMRect) => ({
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      });
      return [...document.querySelectorAll<HTMLElement>("[data-case]")].map(
        (wrapper) => {
          const element =
            wrapper.querySelector("[data-measure]") ??
            wrapper.firstElementChild;
          if (!(element instanceof HTMLElement)) {
            throw new TypeError(`${wrapper.dataset.case}: nothing rendered`);
          }
          const style = getComputedStyle(element);
          const outer = element.getBoundingClientRect();
          const height = outer.height;
          // Chromium serialises `round` as superellipse(1).
          const shape = style.getPropertyValue("corner-top-left-shape");
          const exponent = Number(
            /superellipse\(([\d.]+)\)/u.exec(shape)?.[1] ?? "1"
          );
          const probe = document.createElement("span");
          probe.style.cssText =
            "position:absolute;display:block;height:1cap;width:0;visibility:hidden";
          element.append(probe);
          const cap = probe.getBoundingClientRect().height;
          probe.remove();
          const walker = document.createTreeWalker(
            element,
            NodeFilter.SHOW_TEXT
          );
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
            .filter(
              (mark) => !mark.parentElement?.closest("[data-slot^=badge-]")
            )
            .map((mark) => box(mark.getBoundingClientRect()));
          return {
            id: wrapper.dataset.case ?? "",
            height,
            outer: box(outer),
            // The curve drawn, or null where the browser has no corner-shape.
            exponent: superellipse ? exponent : null,
            cap,
            fontSize: Number.parseFloat(style.fontSize),
            text,
            marks,
          };
        }
      );
    },
    [smoothing, ends.floor, ends.curve] as const
  );
}

const runs: { smoothing: number; ends: Ends }[] = [
  ...smoothings.map((smoothing) => ({ smoothing, ends: themeEnds })),
  { smoothing: 1, ends: movedEnds },
];
const measured: (Measured & { smoothing: number; ends: Ends })[] = [];
for (const { smoothing, ends } of runs) {
  // One page, one run at a time: the runs must not overlap.
  // eslint-disable-next-line no-await-in-loop
  for (const item of await measureAt(smoothing, ends)) {
    measured.push({ ...item, smoothing, ends });
  }
}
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
  const spec = specs.get(item.id);
  const id = `${item.id} @ smoothing ${item.smoothing}${item.ends === themeEnds ? "" : `, floor ${item.ends.floor}, curve ${item.ends.curve}`}`;
  if (!spec) {
    failures.push(`${id}: no specimen with this id`);
    continue;
  }
  const { outer, height, cap, text, marks } = item;
  // Where a label ends (lib/size.ts, labelEnds): the air above and below its
  // capitals, but never less than the floor times its cap height.
  // A label alone on a pill adds part of the round end's cut.
  const alone = spec.kind === "button-text" || spec.kind === "badge-text";
  const round = "shape" in spec && spec.shape === "pill";
  const curve =
    alone && round ? item.ends.curve * (1 - Math.PI / 4) * (height / 2) : 0;
  const t = Math.max((height - cap) / 2 + curve, item.ends.floor * cap);
  const [first] = marks;
  const last = marks.at(-1);
  // Pills keep a true round end; rects take the theme's smoothing. Fields
  // and segments are measured for spacing only.
  const wantExponent =
    "shape" in spec ? (spec.shape === "pill" ? 1 : item.smoothing) : null;
  if (
    wantExponent !== null &&
    item.exponent !== null &&
    item.exponent !== wantExponent
  ) {
    failures.push(
      `${id}: corner is superellipse(${item.exponent}), want superellipse(${wantExponent})`
    );
  }
  const needsText = spec.kind !== "button-icon" && spec.kind !== "select";
  const needsMark = spec.kind !== "button-text" && spec.kind !== "badge-text";
  if (needsText && !text) {
    failures.push(`${id}: label text is missing`);
  }
  if (needsMark && !first) {
    failures.push(`${id}: its mark (glyph, dot or remove button) is missing`);
  }
  const textSpace = text ? text.left - outer.left : 0;
  switch (spec.kind) {
    case "button-text": {
      expectNear(id, "height", height, heights[spec.size], 0.01);
      expectNear(id, "label size", item.fontSize, labels[spec.size], 0.01);
      if (text) {
        // Text ink starts a little inside its box; a button allows 1px for that.
        expectNear(
          id,
          "optical end space",
          textSpace,
          densities[spec.density] * t,
          1
        );
        expectNear(id, "end balance", textSpace, outer.right - text.right, 0.5);
      }
      break;
    }
    case "button-lead":
    case "button-icon": {
      if (first) {
        const glyph = glyphs[spec.size];
        const inset = (height - glyph) / 2;
        expectNear(id, "glyph size", first.right - first.left, glyph, 0.5);
        expectNear(
          id,
          "glyph start inset",
          first.left - outer.left,
          inset,
          0.75
        );
        expectNear(id, "glyph top inset", first.top - outer.top, inset, 0.75);
        if (spec.kind === "button-lead" && text) {
          expectNear(id, "glyph gap", text.left - first.right, 0.6 * inset, 1);
        }
      }
      break;
    }
    case "button-trail": {
      if (last) {
        const glyph = glyphs[spec.size];
        const inset = (height - glyph) / 2;
        expectNear(id, "glyph size", last.right - last.left, glyph, 0.5);
        expectNear(
          id,
          "glyph end inset",
          outer.right - last.right,
          inset,
          0.75
        );
        expectNear(id, "glyph top inset", last.top - outer.top, inset, 0.75);
        if (text) {
          expectNear(id, "glyph gap", last.left - text.right, 0.6 * inset, 1);
          expectNear(id, "optical end space", textSpace, t, 1);
        }
      }
      break;
    }
    case "select": {
      expectNear(id, "height", height, heights[spec.size], 0.01);
      expectNear(id, "label size", item.fontSize, labels[spec.size], 0.01);
      if (last) {
        const glyph = glyphs[spec.size];
        const inset = (height - glyph) / 2;
        expectNear(id, "chevron size", last.right - last.left, glyph, 0.5);
        expectNear(
          id,
          "chevron end inset",
          outer.right - last.right,
          inset,
          0.75
        );
      } else {
        failures.push(`${id}: its chevron is missing`);
      }
      break;
    }
    case "segment": {
      // The segment sits inside the track, so its height is the track's
      // less the inset on each side.
      expectNear(
        id,
        "segment height",
        height,
        heights[spec.size] - 2 * segmentInset,
        0.01
      );
      expectNear(id, "label size", item.fontSize, labels[spec.size], 0.01);
      if (first && text) {
        const glyph = glyphs[spec.size];
        const inset = (height - glyph) / 2;
        expectNear(id, "glyph size", first.right - first.left, glyph, 0.5);
        expectNear(
          id,
          "glyph start inset",
          first.left - outer.left,
          inset,
          0.75
        );
        expectNear(id, "glyph gap", text.left - first.right, 0.6 * inset, 1);
        expectNear(id, "optical end space", outer.right - text.right, t, 1);
      }
      break;
    }
    case "badge-text":
    case "badge-dot":
    case "badge-icon":
    case "badge-dismiss": {
      expectNear(id, "height", height, badgeHeights[spec.size], 0.01);
      const badgeEnd = round ? t : t * 0.75;
      if (spec.kind === "badge-text" && text) {
        expectNear(id, "optical start space", textSpace, badgeEnd, 1);
      }
      if (text && spec.kind !== "badge-dismiss") {
        expectNear(
          id,
          "optical end space",
          outer.right - text.right,
          badgeEnd,
          1
        );
      }
      if (spec.kind === "badge-dot" && first && text) {
        expectNear(
          id,
          "dot gap",
          text.left - first.right,
          dotGaps[spec.size],
          0.5
        );
      }
      if (spec.kind === "badge-icon" && first && text) {
        const inset = (height - (first.right - first.left)) / 2;
        expectNear(
          id,
          "icon start inset",
          first.left - outer.left,
          inset,
          0.75
        );
        expectNear(id, "icon gap", text.left - first.right, inset, 1);
      }
      if (spec.kind === "badge-dismiss" && first && text) {
        const inset = (height - (first.right - first.left)) / 2;
        expectNear(
          id,
          "remove end inset",
          outer.right - first.right,
          inset,
          0.75
        );
        expectNear(id, "remove top inset", first.top - outer.top, inset, 0.75);
        expectNear(id, "remove gap", first.left - text.right, inset, 1);
      }
      break;
    }
    default: {
      const unhandled: never = spec;
      failures.push(`${id}: unhandled specimen ${JSON.stringify(unhandled)}`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} spacing check(s) failed.`);
  process.exit(1);
}
console.log(
  `Spacing: ${specs.size} specimens at ${smoothings.length} corner smoothings, plus moved label-end tokens (${measured.length} measurements) match the optical model.`
);
