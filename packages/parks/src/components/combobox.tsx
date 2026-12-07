"use client";

import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { CheckIcon } from "@solar-icons/react/linear/check";
import { CloseIcon } from "@solar-icons/react/linear/close";
import * as ComboboxPrimitive from "@ui-sdk/react/combobox";
import type { ComponentProps, ReactNode } from "react";

import {
  badgeDismiss,
  badgeLabelClass,
  badgeVariants,
} from "#components/badge";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "#components/input-group";
import { groupLabel } from "#lib/header";
import { trimLabel } from "#lib/label";
import {
  comboboxRowState,
  menuRowIndicator,
  menuRowIndicatorSlot,
  popupRow,
} from "#lib/row";
import { cnState } from "#lib/utils";

const Combobox = ComboboxPrimitive.Combobox;
const ComboboxValue = ComboboxPrimitive.ComboboxValue;

function ComboboxTrigger({
  className,
  children,
  ...props
}: Omit<
  ComponentProps<typeof ComboboxPrimitive.ComboboxTrigger>,
  "children"
> & {
  children?: ReactNode;
}) {
  return (
    <ComboboxPrimitive.ComboboxTrigger
      data-slot="combobox-trigger"
      className={cnState("[&_svg:not([class*='size-'])]:size-4", className)}
      {...props}
    >
      {children}
      <AltArrowDownIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none size-4"
      />
    </ComboboxPrimitive.ComboboxTrigger>
  );
}

function ComboboxClear({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxClear>) {
  return (
    <ComboboxPrimitive.ComboboxClear
      data-slot="combobox-clear"
      aria-label="Clear"
      render={
        <InputGroupButton
          variant="ghost"
          size="icon-xs"
          data-combobox-clear=""
        />
      }
      className={cnState(className)}
      {...props}
    >
      <CloseIcon aria-hidden="true" className="pointer-events-none" />
    </ComboboxPrimitive.ComboboxClear>
  );
}

function ComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  triggerLabel = "Show options",
  clearLabel = "Clear",
  ...props
}: Omit<ComponentProps<typeof ComboboxPrimitive.ComboboxInput>, "className"> & {
  children?: ReactNode;
  /** Classes for the input group that wraps the field. */
  className?: string;
  showTrigger?: boolean;
  showClear?: boolean;
  /** Accessible name for the button that opens the list. */
  triggerLabel?: string;
  /** Accessible name for the button that clears the field. */
  clearLabel?: string;
}) {
  return (
    <InputGroup className={cnState("w-auto", className)}>
      <ComboboxPrimitive.ComboboxInput
        render={<InputGroupInput />}
        disabled={disabled}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <ComboboxTrigger
            render={<InputGroupButton size="icon-xs" variant="ghost" />}
            aria-label={triggerLabel}
            data-slot="input-group-button"
            className="group-has-data-combobox-clear/input-group:hidden data-open:bg-transparent"
            disabled={disabled}
          />
        )}
        {showClear && (
          <ComboboxClear aria-label={clearLabel} disabled={disabled} />
        )}
      </InputGroupAddon>
      {children}
    </InputGroup>
  );
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxContent>) {
  return (
    <ComboboxPrimitive.ComboboxContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      data-slot="combobox-content"
      className={cnState(
        "group/combobox-content isolate z-50 max-h-(--available-height) w-[var(--anchor-width,--spacing(36))] max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-border-muted duration-100 [--combobox-list-height:var(--available-height)] data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 *:data-[slot=input-group]:m-1 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-(--control-h) *:data-[slot=input-group]:border-transparent *:data-[slot=input-group]:bg-fill-subtle *:data-[slot=input-group]:shadow-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className
      )}
      {...props}
    />
  );
}

function ComboboxList({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxList>) {
  return (
    <ComboboxPrimitive.ComboboxList
      data-slot="combobox-list"
      className={cnState(
        "no-scrollbar max-h-[min(--spacing(64),var(--combobox-list-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0",
        className
      )}
      {...props}
    />
  );
}

function ComboboxItem<T>({
  className,
  children,
  ...props
}: Omit<
  ComponentProps<typeof ComboboxPrimitive.ComboboxItem<T>>,
  "children"
> & {
  children?: ReactNode;
}) {
  return (
    <ComboboxPrimitive.ComboboxItem
      data-slot="combobox-item"
      className={cnState(
        popupRow,
        comboboxRowState,
        menuRowIndicator,
        className
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ComboboxItemIndicator className={menuRowIndicatorSlot}>
        <CheckIcon aria-hidden="true" />
      </ComboboxPrimitive.ComboboxItemIndicator>
    </ComboboxPrimitive.ComboboxItem>
  );
}

function ComboboxGroup({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxGroup>) {
  return (
    <ComboboxPrimitive.ComboboxGroup
      data-slot="combobox-group"
      className={cnState(className)}
      {...props}
    />
  );
}

function ComboboxLabel({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxGroupLabel>) {
  return (
    <ComboboxPrimitive.ComboboxGroupLabel
      data-slot="combobox-label"
      className={cnState(groupLabel, "px-1.5 py-1", className)}
      {...props}
    />
  );
}

function ComboboxEmpty({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxEmpty>) {
  return (
    <ComboboxPrimitive.ComboboxEmpty
      data-slot="combobox-empty"
      className={cnState(
        "w-full text-center text-sm text-muted-foreground not-empty:py-2",
        className
      )}
      {...props}
    />
  );
}

function ComboboxSeparator({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxSeparator>) {
  return (
    <ComboboxPrimitive.ComboboxSeparator
      data-slot="combobox-separator"
      className={cnState("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function ComboboxChips({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxChips>) {
  return (
    <ComboboxPrimitive.ComboboxChips
      data-slot="combobox-chips"
      className={cnState(
        "flex min-h-(--control-h) flex-wrap items-center gap-1 rounded-lg border border-input bg-field bg-clip-padding px-2.5 py-1 text-sm transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-focus-ring has-aria-invalid:border-invalid-border has-aria-invalid:ring-3 has-aria-invalid:ring-invalid-ring has-data-[slot=combobox-chip]:px-1",
        className
      )}
      {...props}
    />
  );
}

function ComboboxChip<T>({
  className,
  children,
  showRemove = true,
  removeLabel,
  ...props
}: Omit<
  ComponentProps<typeof ComboboxPrimitive.ComboboxChip<T>>,
  "children"
> & {
  children?: ReactNode;
  showRemove?: boolean;
  /** Overrides the remove button's accessible name, which includes the item's label. */
  removeLabel?: string;
}) {
  return (
    <ComboboxPrimitive.ComboboxChip
      data-slot="combobox-chip"
      data-tone="neutral"
      data-variant="surface"
      data-size="default"
      data-dismiss={showRemove ? "" : undefined}
      className={cnState(
        badgeVariants({ variant: "surface" }),
        showRemove && badgeDismiss.box,
        // The Badge focus ring marks the highlighted chip, so the browser outline goes.
        "outline-none has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {({ label }) => (
        <>
          {trimLabel(children ?? label, badgeLabelClass)}
          {showRemove && (
            <ComboboxPrimitive.ComboboxChipRemove
              className={badgeDismiss.button}
              aria-label={removeLabel ?? `Remove ${label}`}
              data-slot="combobox-chip-remove"
            >
              <CloseIcon aria-hidden="true" className="pointer-events-none" />
            </ComboboxPrimitive.ComboboxChipRemove>
          )}
        </>
      )}
    </ComboboxPrimitive.ComboboxChip>
  );
}

function ComboboxChipsInput({
  className,
  ...props
}: ComponentProps<typeof ComboboxPrimitive.ComboboxInput>) {
  return (
    <ComboboxPrimitive.ComboboxInput
      data-slot="combobox-chip-input"
      className={cnState("min-w-16 flex-1 outline-none", className)}
      {...props}
    />
  );
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
};
