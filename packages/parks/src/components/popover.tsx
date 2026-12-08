"use client";

import * as PopoverPrimitive from "@ui-sdk/react/popover";
import * as React from "react";

import { header, headerDescription, headerTitle } from "#lib/header";
import { floatingPanel, isolateOverlayEscape } from "#lib/overlay-frame";
import { cnState } from "#lib/utils";

const Popover = PopoverPrimitive.Popover;

function PopoverTrigger(
  props: React.ComponentProps<typeof PopoverPrimitive.PopoverTrigger>
) {
  return (
    <PopoverPrimitive.PopoverTrigger data-slot="popover-trigger" {...props} />
  );
}

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  variant = "default",
  onKeyDown,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverContent> & {
  /** A frame preserves the surrounding page typography and shell geometry. */
  variant?: "default" | "frame";
}) {
  return (
    <PopoverPrimitive.PopoverContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="popover-content"
      data-variant={variant}
      className={cnState(
        floatingPanel,
        "flex w-72 flex-col",
        variant === "frame"
          ? "gap-0 rounded-[calc((var(--radius)+var(--spacing)*2)*var(--corner-scale))] px-2 text-[length:inherit] leading-[inherit] shadow-(--shadow-frame) data-closed:slide-out-to-left-2"
          : "gap-2.5 rounded-lg p-2.5 text-sm shadow-md data-open:zoom-in-95 data-closed:zoom-out-95",
        className
      )}
      {...props}
      onKeyDown={isolateOverlayEscape(onKeyDown)}
    />
  );
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cnState(header, "text-sm", className)}
      {...props}
    />
  );
}

function PopoverTitle({
  className,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverTitle>) {
  return (
    <PopoverPrimitive.PopoverTitle
      data-slot="popover-title"
      className={cnState(headerTitle, "font-medium", className)}
      {...props}
    />
  );
}

function PopoverDescription({
  className,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverDescription>) {
  return (
    <PopoverPrimitive.PopoverDescription
      data-slot="popover-description"
      className={cnState(headerDescription, "mt-0.5", className)}
      {...props}
    />
  );
}

export {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
