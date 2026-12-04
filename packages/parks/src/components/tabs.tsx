"use client";

import * as TabsPrimitive from "@ui-sdk/react/tabs";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { segmentItem, segmentTrack } from "#lib/segment";
import type { ControlSize } from "#lib/size";
import { cnState } from "#lib/utils";

function Tabs<Value extends string>({
  className,
  activation = "manual",
  ...props
}: Parameters<typeof TabsPrimitive.Tabs<Value>>[0]) {
  return (
    <TabsPrimitive.Tabs
      data-slot="tabs"
      activation={activation}
      className={cnState(
        "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
        className
      )}
      {...props}
    />
  );
}

/*
 * The default list is the shared segmented control (#lib/segment), so Tabs
 * and a segmented ToggleGroup look the same. Use Tabs when each choice
 * shows its own panel; for a filter or view switch with no panel, use
 * ToggleGroup. `line` is an underline strip for page-level sections.
 */
const tabsListVariants = cva(
  `group/tabs-list ${segmentTrack} justify-center group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col`,
  {
    variants: {
      variant: {
        default: "",
        line: "gap-1 rounded-none bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function TabsList({
  className,
  variant = "default",
  size = "default",
  ...props
}: ComponentProps<typeof TabsPrimitive.TabsList> &
  VariantProps<typeof tabsListVariants> & { size?: ControlSize }) {
  return (
    <TabsPrimitive.TabsList
      data-slot="tabs-list"
      data-variant={variant}
      data-size={size}
      className={cnState(tabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.TabsTab>) {
  return (
    <TabsPrimitive.TabsTab
      className={cnState(
        segmentItem,
        "group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start focus-visible:outline-1 focus-visible:outline-ring",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:shadow-none group-data-[variant=line]/tabs-list:aria-selected:border-transparent group-data-[variant=line]/tabs-list:aria-selected:bg-transparent group-data-[variant=line]/tabs-list:aria-selected:shadow-none",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:-bottom-1.25 group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-end-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:aria-selected:after:opacity-100",
        className
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.TabsPanel>) {
  return (
    <TabsPrimitive.TabsPanel
      className={cnState("flex-1 text-sm outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
