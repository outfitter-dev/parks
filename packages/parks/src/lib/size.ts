/*
 * One size scale for controls: xs, sm, default, lg and xl, at 24, 28,
 * 32 (the theme's --control-h), 36 and 40px. The table itself lives once,
 * in the `control-*` utilities in styles/globals.css: each step sets the
 * height (--size-h), glyph box (--size-glyph) and label size (--size-text).
 * Button, Toggle, Input, Select and the segmented control read those
 * variables, so any two controls of the same size line up in a row and
 * carry the same glyph and label. Components that are not controls (Badge,
 * Avatar, Item) use the same names for their own steps.
 *
 * Icon-only is a size on the components that take one: `icon`, `icon-xs`,
 * `icon-sm`, `icon-lg` and `icon-xl` keep the height and make the control
 * square.
 *
 * `controlSize` applies a step directly. `controlSizeByData` applies the
 * step named by the element's own `data-size`, for components that set it.
 */
export const controlSize = {
  xs: "control-xs",
  sm: "control-sm",
  default: "control-default",
  lg: "control-lg",
  xl: "control-xl",
} as const;

export type ControlSize = keyof typeof controlSize;

export const controlSizeByData =
  "control-default data-[size=xs]:control-xs data-[size=sm]:control-sm data-[size=lg]:control-lg data-[size=xl]:control-xl";

/*
 * Where a label ends, for anything with a label between two ends: controls
 * here and Badge. Set --end-h to the height the ends sit in, and optionally
 * --end-density (1, or 0.6 compact). The label ends at
 *
 *   max((h - 1cap) / 2, --label-end-floor × 1cap)
 *
 * from the outer edge: the air above and below its capitals, but never less
 * than about its own cap height (docs/ui.md, "Optical spacing"). The rule is
 * the same on every shape; a pill's round end needs no extra term. The 1px
 * is the transparent border.
 */
export const labelEnds =
  "px-[calc(var(--end-density,1)*max((var(--end-h)-1cap)/2,var(--label-end-floor,1.1)*1cap)-1px)]";

/*
 * The shared spacing rule for a control's ends, on a control of height
 * --pad-h (the control height unless the control sits inside a track):
 *
 * - a label ends where `labelEnds` puts it, scaled by --control-density (1,
 *   or 0.6 compact);
 * - a leading or trailing glyph sits (h - g) / 2 from the end, as far as
 *   from the top and bottom;
 * - the gap between glyph and label is 0.6 of that inset.
 *
 * The 1px in each calc is the control's transparent border.
 */
export const controlPadding = `[--end-h:var(--pad-h,var(--size-h))] [--end-density:var(--control-density,var(--button-density,1))] ${labelEnds} [--glyph-inset:calc((var(--pad-h,var(--size-h))-var(--size-glyph))/2)] gap-[calc(0.6*var(--glyph-inset))] has-data-[icon=inline-start]:ps-[calc(var(--glyph-inset)-1px)] has-data-[icon=inline-end]:pe-[calc(var(--glyph-inset)-1px)]`;
