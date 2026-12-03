"use client";

import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { CheckIcon } from "@solar-icons/react/linear/check";
import * as MenuPrimitive from "@ui-sdk/react/menu";
import * as React from "react";

import { groupLabel } from "#lib/header";
import {
  menuRow,
  menuRowFocusChildren,
  menuRowIndicator,
  menuRowIndicatorSlot,
} from "#lib/row";
import { isTone } from "#lib/tone";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

const DropdownMenu = MenuPrimitive.Menu;

function DropdownMenuTrigger(
  props: React.ComponentProps<typeof MenuPrimitive.MenuTrigger>
) {
  return (
    <MenuPrimitive.MenuTrigger data-slot="dropdown-menu-trigger" {...props} />
  );
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuContent>) {
  return (
    <MenuPrimitive.MenuContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="dropdown-menu-content"
      className={cnState(
        "isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-border-muted duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95",
        className
      )}
      {...props}
    />
  );
}

function DropdownMenuGroup(
  props: React.ComponentProps<typeof MenuPrimitive.MenuGroup>
) {
  return <MenuPrimitive.MenuGroup data-slot="dropdown-menu-group" {...props} />;
}

function DropdownMenuLabel({
  className,
  indent,
  inset,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuGroupLabel> & {
  /** Line the label up with items that have a leading icon. */
  indent?: boolean;
  /** shadcn's name for `indent`. */
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.MenuGroupLabel
      data-slot="dropdown-menu-label"
      data-indent={indent ?? inset}
      className={cnState(groupLabel, "px-1.5 py-1 data-indent:ps-7", className)}
      {...props}
    />
  );
}

function DropdownMenuItem({
  className,
  closeOnClick,
  closeOnSelect = closeOnClick,
  indent,
  inset,
  variant = "default",
  tone: toneProp,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuItem> & {
  /** Indent past the icon column of items with a leading icon. */
  indent?: boolean;
  /** shadcn's name for `indent`. */
  inset?: boolean;
  /** shadcn's name for a destructive item: an alias for `tone="destructive"`. */
  variant?: "default" | "destructive";
  /** The item's colour role (see #lib/tone). Defaults to neutral. */
  tone?: Tone;
  /** Compatibility alias for `closeOnSelect`. */
  closeOnClick?: boolean;
}) {
  const tone: Tone = isTone(toneProp)
    ? toneProp
    : variant === "destructive"
      ? "destructive"
      : "neutral";
  return (
    <MenuPrimitive.MenuItem
      data-slot="dropdown-menu-item"
      data-indent={indent ?? inset}
      data-variant={tone === "destructive" ? "destructive" : variant}
      data-tone={tone}
      closeOnSelect={closeOnSelect}
      className={cnState(
        menuRow,
        "group/dropdown-menu-item data-[tone=neutral]:focus:**:text-accent-foreground not-data-[tone=neutral]:text-tone-strong not-data-[tone=neutral]:focus:bg-tone-fill not-data-[tone=neutral]:focus:text-tone-strong not-data-[tone=neutral]:*:[svg]:text-tone-strong",
        className
      )}
      {...props}
    />
  );
}

const DropdownMenuSub = MenuPrimitive.MenuSub;

function DropdownMenuSubTrigger({
  className,
  indent,
  inset,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof MenuPrimitive.MenuSubTrigger>,
  "children"
> & {
  children?: React.ReactNode;
  /** Indent past the icon column of items with a leading icon. */
  indent?: boolean;
  /** shadcn's name for `indent`. */
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.MenuSubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-indent={indent ?? inset}
      className={cnState(
        menuRow,
        menuRowFocusChildren,
        "data-open:bg-accent data-open:text-accent-foreground",
        className
      )}
      {...props}
    >
      {children}
      <AltArrowRightIcon
        aria-hidden="true"
        className="ms-auto rtl:rotate-180"
      />
    </MenuPrimitive.MenuSubTrigger>
  );
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "end",
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cnState(
        "w-auto min-w-24 rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-border-muted duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className
      )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

function DropdownMenuCheckboxItem({
  className,
  closeOnClick,
  closeOnSelect = closeOnClick,
  children,
  checked,
  value,
  indent,
  inset,
  ...props
}: Omit<
  React.ComponentProps<typeof MenuPrimitive.MenuCheckboxItem>,
  "children" | "value"
> & {
  children?: React.ReactNode;
  value?: string;
  /** Indent past the icon column of items with a leading icon. */
  indent?: boolean;
  /** shadcn's name for `indent`. */
  inset?: boolean;
  /** Compatibility alias for `closeOnSelect`. */
  closeOnClick?: boolean;
}) {
  const id = React.useId();
  return (
    <MenuPrimitive.MenuCheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-indent={indent ?? inset}
      className={cnState(
        menuRow,
        menuRowFocusChildren,
        menuRowIndicator,
        className
      )}
      checked={checked}
      closeOnSelect={closeOnSelect}
      value={value ?? id}
      {...props}
    >
      <span
        className={menuRowIndicatorSlot}
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.MenuItemIndicator>
          <CheckIcon aria-hidden="true" />
        </MenuPrimitive.MenuItemIndicator>
      </span>
      {children}
    </MenuPrimitive.MenuCheckboxItem>
  );
}

function DropdownMenuRadioGroup<T extends string>(
  props: React.ComponentProps<typeof MenuPrimitive.MenuRadioGroup<T>>
) {
  return (
    <MenuPrimitive.MenuRadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  );
}

function DropdownMenuRadioItem({
  className,
  closeOnClick,
  closeOnSelect = closeOnClick,
  children,
  indent,
  inset,
  ...props
}: Omit<
  React.ComponentProps<typeof MenuPrimitive.MenuRadioItem>,
  "children"
> & {
  children?: React.ReactNode;
  /** Indent past the icon column of items with a leading icon. */
  indent?: boolean;
  /** shadcn's name for `indent`. */
  inset?: boolean;
  /** Compatibility alias for `closeOnSelect`. */
  closeOnClick?: boolean;
}) {
  return (
    <MenuPrimitive.MenuRadioItem
      data-slot="dropdown-menu-radio-item"
      data-indent={indent ?? inset}
      closeOnSelect={closeOnSelect}
      className={cnState(
        menuRow,
        menuRowFocusChildren,
        menuRowIndicator,
        className
      )}
      {...props}
    >
      <span
        className={menuRowIndicatorSlot}
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.MenuItemIndicator>
          <CheckIcon aria-hidden="true" />
        </MenuPrimitive.MenuItemIndicator>
      </span>
      {children}
    </MenuPrimitive.MenuRadioItem>
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuSeparator>) {
  return (
    <MenuPrimitive.MenuSeparator
      data-slot="dropdown-menu-separator"
      className={cnState("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cnState(
        "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className
      )}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
