/**
 * Browser measurement. A probe is a span placed inside an inspector scope
 * (so it inherits that scope's theme, mode and tone) and painted with one
 * colour expression. getComputedStyle gives the resolved colour; a 1×1
 * canvas turns it into the sRGB bytes a screen shows, compositing over the
 * scope's background when the colour is translucent.
 */
import { contrastRatio } from "@outfitter/parks/rules/contrast";
import type { Rgb } from "@outfitter/parks/rules/contrast";

export type Measured = {
  /** The computed colour, as the browser serialises it. */
  css: string;
  /** The same colour in oklch, converted by the browser. */
  oklch: string;
  /** Straight sRGB bytes and alpha. */
  rgb: Rgb;
  alpha: number;
  hex: string;
};

const sentinel = "rgb(1, 2, 3)";

let context: CanvasRenderingContext2D | null = null;

function canvas(): CanvasRenderingContext2D {
  if (!context) {
    const element = document.createElement("canvas");
    element.width = 1;
    element.height = 1;
    context = element.getContext("2d", { willReadFrequently: true });
  }
  if (!context) {
    throw new Error("No 2D canvas context");
  }
  return context;
}

/** Paint layers bottom to top; each layer may carry its own opacity. */
export function paint(
  layers: readonly (
    | string
    | {
        color: string;
        alpha: number;
        blend?: GlobalCompositeOperation;
      }
  )[]
): Rgb {
  const ctx = canvas();
  ctx.clearRect(0, 0, 1, 1);
  for (const layer of layers) {
    const { color, alpha, blend } =
      typeof layer === "string"
        ? { color: layer, alpha: 1, blend: "source-over" as const }
        : layer;
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = blend ?? "source-over";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  const [red = 0, green = 0, blue = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

function straight(color: string): { rgb: Rgb; alpha: number } {
  const ctx = canvas();
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = ctx.getImageData(
    0,
    0,
    1,
    1
  ).data;
  return {
    rgb: [red, green, blue],
    alpha: Math.round((alpha / 255) * 100) / 100,
  };
}

export function hexOf([red, green, blue]: Rgb): string {
  return `#${[red, green, blue].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function round(value: string, places: number): string {
  const number = Number(value);
  return Number.isFinite(number)
    ? String(Number(number.toFixed(places)))
    : value;
}

/** oklch(L C H / a) with readable precision. */
function tidyOklch(css: string): string {
  const match = /oklch\(([^)]*)\)/u.exec(css);
  if (!match?.[1]) {
    return css;
  }
  const [channels = "", alpha] = match[1].split("/").map((part) => part.trim());
  const [l = "", c = "", h = ""] = channels.split(/\s+/u);
  const body = `${round(l, 3)} ${round(c, 3)} ${h === "none" ? "0" : round(h, 1)}`;
  return alpha && alpha !== "1"
    ? `oklch(${body} / ${round(alpha, 2)})`
    : `oklch(${body})`;
}

/**
 * Resolve one colour expression inside a scope. Returns undefined when the
 * expression does not resolve to a colour (an unset property, a number).
 */
export function probe(
  scope: Element,
  value: string,
  tone?: string
): Measured | undefined {
  const holder = document.createElement("span");
  holder.style.color = sentinel;
  holder.setAttribute("aria-hidden", "true");
  const element = document.createElement("span");
  if (tone) {
    element.dataset.tone = tone;
  }
  holder.append(element);
  scope.append(holder);
  try {
    element.style.color = value;
    const css = getComputedStyle(element).color;
    if (css === sentinel || element.style.color === "") {
      return undefined;
    }
    element.style.color = `oklch(from ${css} l c h / alpha)`;
    const oklch = tidyOklch(getComputedStyle(element).color);
    const { rgb, alpha } = straight(css);
    return { css, oklch, rgb, alpha, hex: hexOf(rgb) };
  } finally {
    holder.remove();
  }
}

/** Two measurements agree when every sRGB byte is within one step. */
export function agree(one: Measured, two: Measured): boolean {
  return (
    one.rgb.every(
      (part, index) => Math.abs(part - (two.rgb[index] ?? 0)) <= 1
    ) && Math.abs(one.alpha - two.alpha) <= 0.01
  );
}

export type Pair = {
  label: Rgb;
  fill: Rgb;
  ratio: number;
};

/**
 * A label on a fill, both composited over the scope background, with the
 * element's own opacity applied to the layer as a browser does.
 */
export function pairOn(
  background: Measured,
  fill: Measured,
  label: Measured,
  opacity = 1,
  blend: GlobalCompositeOperation = "source-over"
): Pair {
  const fillRgb = paint([background.css, { color: fill.css, alpha: opacity }]);
  // Complete the isolated button before adding its backdrop. Mask the
  // group once for disabled opacity, retaining any alpha in the fill.
  const labelRgb = paint([
    fill.css,
    { color: label.css, alpha: 1, blend },
    { color: "black", alpha: opacity, blend: "destination-in" },
    { color: background.css, alpha: 1, blend: "destination-over" },
  ]);
  return {
    fill: fillRgb,
    label: labelRgb,
    ratio: contrastRatio(labelRgb, fillRgb),
  };
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}
