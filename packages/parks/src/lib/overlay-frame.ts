import type { KeyboardEvent } from "react";

const popupSurface =
  "isolate z-50 bg-popover text-popover-foreground outline-hidden";

/** How every anchored popup arrives: it fades in, sliding from its anchor. */
export const popupEnter =
  "origin-(--transform-origin) data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0";

/** The slight scale that list popups and tooltips add to `popupEnter`. */
export const popupZoom = "data-open:zoom-in-95 data-closed:zoom-out-95";

/** Popover and Hover Card: a free-form panel beside its anchor. */
export const floatingPanel = [
  popupSurface,
  popupEnter,
  "ring-1 ring-border-muted duration-100",
].join(" ");

/**
 * Menu, Select and Combobox: a list that drops from its trigger. Each caller
 * adds its own size, scrolling and edge (`ring-1` or, where the popup clips its
 * content, `inset-ring-1`).
 */
export const listPopup = [
  popupSurface,
  popupEnter,
  popupZoom,
  "rounded-lg shadow-md duration-100",
].join(" ");

export const dialogBackdrop =
  "fixed inset-0 isolate z-50 bg-overlay duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0";

export const centeredDialogFrame =
  "fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-popover-foreground ring-1 ring-border-muted duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

/** The tinted action bar that closes a Dialog or Alert Dialog. */
export const dialogFooter =
  "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-fill-subtle p-4 sm:flex-row sm:justify-end";

/**
 * Stops `Escape` from bubbling out of a Parks overlay into an outer overlay
 * managed by another library (such as Base UI), which ignores
 * `defaultPrevented` and relies on propagation stopping.
 */
export function isolateOverlayEscape<E extends KeyboardEvent>(
  onKeyDown?: (event: E) => void
): (event: E) => void {
  return (event) => {
    onKeyDown?.(event);
    if (event.key === "Escape" && !event.nativeEvent.isComposing) {
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
    }
  };
}

/**
 * Stops `Escape` from bubbling out of a trigger (such as SelectTrigger) that
 * handles `Escape` directly while its popup is expanded, letting `Escape` pass
 * through when closed.
 */
export function isolateExpandedTriggerEscape<E extends KeyboardEvent>(
  onKeyDown?: (event: E) => void
): (event: E) => void {
  return (event) => {
    onKeyDown?.(event);
    if (
      event.key === "Escape" &&
      !event.nativeEvent.isComposing &&
      event.currentTarget.getAttribute("aria-expanded") === "true"
    ) {
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
    }
  };
}
