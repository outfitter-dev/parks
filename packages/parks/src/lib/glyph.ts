/**
 * Optical centering for Solar glyphs. A glyph is placed by its box; these
 * helpers turn where its weight actually sits into a small shift toward the
 * box centre. scripts/glyph-offsets.tsx measures every glyph and writes the
 * shifts into styles/glyphs.css, so apps get them from the stylesheet.
 */

/** Families that share a strength, set in the theme as --optical-<kind>. */
export type GlyphKind = "media" | "caret" | "chevron" | "arrow" | "other";

/** A point in the glyph's 24 by 24 viewBox. */
export type GlyphPoint = { readonly x: number; readonly y: number };

/** Where a rasterized glyph's weight sits, in viewBox units. */
export type GlyphMeasure = {
  readonly style: string;
  readonly name: string;
  /** Pixel area over convex hull area: 1 for a solid shape, low for a line. */
  readonly fill: number;
  /** Alpha-weighted centre of the drawn pixels. */
  readonly mass: GlyphPoint;
  /** Centroid of the drawn pixels' convex hull. */
  readonly hull: GlyphPoint;
};

/**
 * The settled tuning (PARK-18). Shifts are worked out at a reference size
 * and stored as a share of the box, so they scale with the glyph.
 */
export const glyphOptics = {
  /** Size the floor is judged at, in pixels. */
  referenceSize: 16,
  /** Share of the measured distance the glyph moves. */
  strength: 0.5,
  /** Largest shift, as a share of the box. */
  cap: 0.25,
  /** Shifts under this many pixels at the reference size are dropped. */
  floor: 0.15,
  /** How strongly a diagonal shift is damped, 0 to 1. */
  diagonalDamping: 1,
} as const;

/**
 * Sorts a glyph into the family whose --optical-<kind> strength it takes.
 *
 * @example glyphKind("alt-arrow-right", "linear") // "chevron"
 */
export function glyphKind(name: string, style: string): GlyphKind {
  if (/^(?:play|pause|skip-next|rewind-forward|volume-loud)$/u.test(name)) {
    return "media";
  }
  if (name.includes("alt-arrow")) {
    return style === "linear" ? "chevron" : "caret";
  }
  if (name.startsWith("arrow-") || /^(?:upload|share|cursor)$/u.test(name)) {
    return "arrow";
  }
  return "other";
}

/**
 * The glyph's visual centre. Solid glyphs use their pixel mass; line glyphs
 * lean on their outline's hull, since a stroke's mass follows where the
 * lines happen to run.
 */
export function visualCentre(measure: GlyphMeasure): GlyphPoint {
  const weight = Math.min(1, Math.max(0, (measure.fill - 0.35) / 0.4));
  return {
    x: weight * measure.mass.x + (1 - weight) * measure.hull.x,
    y: weight * measure.mass.y + (1 - weight) * measure.hull.y,
  };
}

/**
 * The shift that moves a glyph toward optical centre, as a share of its box
 * (0.02 is 2%). Diagonal shifts are damped away: a diagonal arrow reads as
 * centred when its box is.
 *
 * @example opticalShift(playMeasure) // { x: 0.033, y: 0 }
 */
export function opticalShift(measure: GlyphMeasure): GlyphPoint {
  const centre = visualCentre(measure);
  const dx = (12 - centre.x) / 24;
  const dy = (12 - centre.y) / 24;
  const length = dx * dx + dy * dy;
  const diagonal = length === 0 ? 0 : (2 * Math.abs(dx * dy)) / length;
  const damp = 1 - glyphOptics.diagonalDamping * diagonal;
  const floor = glyphOptics.floor / glyphOptics.referenceSize;
  const settle = (value: number) => {
    const shift = Math.min(
      glyphOptics.cap,
      Math.max(-glyphOptics.cap, value * damp * glyphOptics.strength)
    );
    return Math.abs(shift) < floor ? 0 : shift;
  };
  return { x: settle(dx), y: settle(dy) };
}
