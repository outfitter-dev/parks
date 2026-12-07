"use client";

import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import { CheckIcon } from "@solar-icons/react/linear/check";
import * as SelectPrimitive from "@ui-sdk/react/select";
import type { ComponentProps, ReactNode } from "react";

import { groupLabel } from "#lib/header";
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
        `flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-field py-2 ps-2.5 pe-[calc((var(--size-h)-var(--size-glyph))/2-1px)] text-(length:--size-text) whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-invalid-border aria-invalid:ring-3 aria-invalid:ring-invalid-ring data-placeholder:text-muted-foreground h-(--size-h) ${controlSizeByData} data-[size=xs]:rounded-md data-[size=sm]:rounded-md *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 hover:bg-field-hover [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--size-glyph)`,
        className
      )}
      {...props}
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
        "isolate z-50 w-[var(--anchor-width,--spacing(36))] max-w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-hidden rounded-lg border-0 bg-popover p-0 text-popover-foreground shadow-md inset-ring-1 inset-ring-border-muted duration-100 [--select-list-height:var(--available-height)] data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className
      )}
      {...props}
    >
      <SelectPrimitive.SelectScrollUpArrow
        className={cnState(scrollArrow, "top-0")}
      >
        <AltArrowUpIcon aria-hidden="true" />
      </SelectPrimitive.SelectScrollUpArrow>
      {/* Scroll arrows overlay the list so showing them can't shift the aligned row. */}
      {/* The list inset covers the trigger edge when an end option is aligned. */}
      <SelectPrimitive.SelectList className="max-h-(--select-list-height) overflow-x-hidden overflow-y-auto overscroll-contain px-[calc(var(--spacing)+1px)] py-1.5">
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
