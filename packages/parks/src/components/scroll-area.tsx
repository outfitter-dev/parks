"use client";

import * as ScrollAreaPrimitive from "@ui-sdk/react/scroll-area";
import * as React from "react";

import { cnState } from "#lib/utils";

function ScrollArea({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof ScrollAreaPrimitive.ScrollArea>,
  "children"
> & {
  children?: React.ReactNode;
}) {
  return (
    <ScrollAreaPrimitive.ScrollArea
      data-slot="scroll-area"
      className={cnState("relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaViewport
        data-slot="scroll-area-viewport"
        className="focus-visible:ring-focus-ring size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-3 focus-visible:outline-1"
      >
        <ScrollAreaPrimitive.ScrollAreaContent>
          {children}
        </ScrollAreaPrimitive.ScrollAreaContent>
      </ScrollAreaPrimitive.ScrollAreaViewport>
      <ScrollBar />
      <ScrollAreaPrimitive.ScrollAreaCorner />
    </ScrollAreaPrimitive.ScrollArea>
  );
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cnState(
        "flex touch-none p-px transition-colors select-none data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:border-t data-[orientation=horizontal]:border-t-transparent data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:border-s data-[orientation=vertical]:border-s-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="bg-border relative flex-1 rounded-full"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollBar };
