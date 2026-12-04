/*
 * The one segmented control: a muted track holding segments, the selected
 * one raised. Tabs (`TabsList` default variant) and `ToggleGroup` (default
 * variant) both draw with it, so a filter and a tab strip look the same.
 * It starts from shadcn's TabsList and TabsTrigger class lists.
 *
 * The track takes `data-size` (xs, sm, default, lg, xl) and is that control
 * height (the steps in #lib/size). A segment takes the step's glyph and
 * label sizes and the shared end spacing (`controlPadding`) on its own
 * height, the track's less its 3px inset on each side. A segment is
 * selected when it carries `aria-selected` (Tabs) or `data-pressed` (Toggle).
 */
import { controlPadding, controlSizeByData } from "#lib/size";

/** The track. */
export const segmentTrack = `group/segment inline-flex h-(--size-h) w-fit items-center rounded-lg bg-muted p-0.75 text-muted-foreground ${controlSizeByData} data-[size=xs]:rounded-md data-[size=sm]:rounded-md`;

/** A segment inside the track. */
export const segmentItem = `relative inline-flex h-full flex-1 items-center justify-center rounded-md border border-transparent text-(length:--size-text) font-medium [--pad-h:calc(var(--size-h)-2*var(--spacing)*0.75)] ${controlPadding} whitespace-nowrap text-tab-text transition-all outline-none hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 group-data-[size=xs]/segment:rounded-sm group-data-[size=sm]/segment:rounded-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--size-glyph) aria-selected:border-tab-active-border aria-selected:bg-tab-active aria-selected:text-foreground aria-selected:shadow-sm data-pressed:border-tab-active-border data-pressed:bg-tab-active data-pressed:text-foreground data-pressed:shadow-sm`;
