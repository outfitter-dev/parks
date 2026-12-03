"use client";

import { renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { navRow } from "#lib/row";
import { cnState } from "#lib/utils";

/*
 * A nav row: an icon, a label and an optional count or mark at the end.
 * Based on shadcn's SidebarMenuButton without the sidebar context. `current`
 * marks the page the user is on (aria-current="page"), and renders the same
 * fill as a selected Item.
 */
const navItemVariants = cva(navRow, {
  variants: {
    size: {
      default: "h-(--control-h)",
      sm: "h-7 text-xs",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

type NavItemVariants = VariantProps<typeof navItemVariants>;
type NavItemProps = ComponentProps<"a"> &
  NavItemVariants & {
    render?: RenderProp<{
      slot: "nav-item";
      size: NavItemVariants["size"];
      current: boolean;
    }>;
    /** The page the user is on. Sets aria-current="page". */
    current?: boolean;
  };

/**
 * @example
 * <NavItem href="/inbox" current>
 *   <InboxIcon />
 *   Inbox
 *   <Badge count={3} className="ms-auto" />
 * </NavItem>
 */
function NavItem({
  className,
  size = "default",
  current = false,
  render,
  ...props
}: NavItemProps) {
  return renderElement(
    "a",
    {
      "data-slot": "nav-item",
      "data-size": size,
      "data-current": current ? "" : undefined,
      "aria-current": current ? "page" : undefined,
      className: cnState(navItemVariants({ size }), className),
      ...props,
    },
    render,
    { slot: "nav-item", size, current }
  );
}

export { NavItem, navItemVariants, type NavItemProps };
