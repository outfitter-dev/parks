"use client";

import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import { CheckIcon } from "@solar-icons/react/linear/check";
import * as SelectPrimitive from "@ui-sdk/react/select";
import type { ComponentProps, ReactNode } from "react";

import { groupLabel } from "#lib/header";
import {
  isolateExpandedTriggerEscape,
  isolateOverlayEscape,
  listPopup,
} from "#lib/overlay-frame";
import {
  comboboxRowState,
  menuRowIndicator,
  menuRowIndicatorSlot,
  popupRow,
} from "#lib/row";
import { controlSizeByData } from "#lib/size";
import type { ControlSize } from "#lib/size";
import { cnState } from "#lib/utils";

const Select = SelectPrimitive.Select;

function SelectGroup({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.SelectGroup>) {
  return (
    <SelectPrimitive.SelectGroup
      data-slot="select-group"
      className={cnState("scroll-my-1 py-1 first:pt-0 last:pb-0", className)}
      {...props}
    />
  );
}

function SelectValue({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.SelectValue>) {
  return (
    <SelectPrimitive.SelectValue
      data-slot="select-value"
      className={cnState("flex flex-1 text-left", className)}
      {...props}
    />
  );
}

function SelectTrigger({
  className,
  size = "default",
  children,
  onKeyDown,
  ...props
}: Omit<ComponentProps<typeof SelectPrimitive.SelectTrigger>, "children"> & {
  children?: ReactNode;
  /** The control scale: xs, sm, default, lg or xl (see #lib/size). */
  size?: ControlSize;
}) {
  return (
    <SelectPrimitive.SelectTrigger
      data-slot="select-trigger"
      data-size={size}
      className={cnState(
        `field-box flex w-fit items-center justify-between gap-1.5 py-2 ps-2.5 pe-[calc((var(--size-h)-var(--size-glyph))/2-1px)] text-(length:--size-text) whitespace-nowrap select-none focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:invalid-ring data-placeholder:text-muted-foreground h-(--size-h) ${controlSizeByData} data-[size=xs]:rounded-md data-[size=sm]:rounded-md *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 hover:bg-field-hover [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--size-glyph)`,
        className
      )}
      {...props}
      onKeyDown={isolateExpandedTriggerEscape(onKeyDown)}
    >
      {children}
      <AltArrowDownIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none size-(--size-glyph)"
      />
    </SelectPrimitive.SelectTrigger>
  );
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "start",
  alignItemWithTrigger = true,
  onKeyDown,
  ...props
}: Omit<ComponentProps<typeof SelectPrimitive.SelectContent>, "children"> & {
  children: ReactNode;
}) {
  return (
    <SelectPrimitive.SelectContent
      data-slot="select-content"
      data-align-trigger={alignItemWithTrigger}
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignItemWithTrigger={alignItemWithTrigger}
      className={cnState(
        listPopup,
        "w-[var(--anchor-width,--spacing(36))] max-w-(--anchor-width) min-w-36 overflow-hidden border-0 p-0 inset-ring-1 inset-ring-border-muted [--select-list-height:var(--available-height)] data-[align-trigger=true]:animate-none data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2",
        className
      )}
      {...props}
      onKeyDown={isolateOverlayEscape(onKeyDown)}
    >
      <SelectPrimitive.SelectScrollUpArrow
        className={cnState(scrollArrow, "top-0")}
      >
        <AltArrowUpIcon aria-hidden="true" />
      </SelectPrimitive.SelectScrollUpArrow>
      {/* Scroll arrows overlay the list so showing them can't shift the aligned row. */}
      {/* The even inset (1px inset-ring + --spacing) matches Menu/Combobox p-1 + outer ring and aligns SelectItem text with SelectTrigger. */}
      <SelectPrimitive.SelectList className="max-h-(--select-list-height) overflow-x-hidden overflow-y-auto overscroll-contain p-[calc(var(--spacing)+1px)]">
        {children}
      </SelectPrimitive.SelectList>
      <SelectPrimitive.SelectScrollDownArrow
        className={cnState(scrollArrow, "bottom-0")}
      >
        <AltArrowDownIcon aria-hidden="true" />
      </SelectPrimitive.SelectScrollDownArrow>
    </SelectPrimitive.SelectContent>
  );
}

const scrollArrow =
  "absolute inset-x-0 z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg]:size-4";

function SelectGroupLabel({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.SelectGroupLabel>) {
  return (
    <SelectPrimitive.SelectGroupLabel
      data-slot="select-group-label"
      className={cnState(groupLabel, "px-1.5 py-1", className)}
      {...props}
    />
  );
}

function SelectItem<T>({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof SelectPrimitive.SelectItem<T>>, "children"> & {
  children?: ReactNode;
}) {
  return (
    <SelectPrimitive.SelectItem
      data-slot="select-item"
      className={cnState(
        popupRow,
        comboboxRowState,
        menuRowIndicator,
        "*:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <SelectPrimitive.SelectItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.SelectItemText>
      <SelectPrimitive.SelectItemIndicator className={menuRowIndicatorSlot}>
        <CheckIcon aria-hidden="true" />
      </SelectPrimitive.SelectItemIndicator>
    </SelectPrimitive.SelectItem>
  );
}

function SelectSeparator({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.SelectSeparator>) {
  return (
    <SelectPrimitive.SelectSeparator
      data-slot="select-separator"
      className={cnState(
        "pointer-events-none -mx-1 my-1 h-px bg-border",
        className
      )}
      {...props}
    />
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectGroupLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
export { SelectLabel } from "@ui-sdk/react/select";
export type { SelectProps } from "@ui-sdk/react/select";
