"use client";

import * as TooltipPrimitive from "@ui-sdk/react/tooltip";
import type { ComponentProps, ReactNode } from "react";

import { popupEnter, popupZoom } from "#lib/overlay-frame";
import { cnState } from "#lib/utils";

function Tooltip({
  delay = 0,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Tooltip>) {
  return <TooltipPrimitive.Tooltip delay={delay} {...props} />;
}

function TooltipTrigger(
  props: ComponentProps<typeof TooltipPrimitive.TooltipTrigger>
) {
  return (
    <TooltipPrimitive.TooltipTrigger data-slot="tooltip-trigger" {...props} />
  );
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: Omit<ComponentProps<typeof TooltipPrimitive.TooltipContent>, "children"> & {
  children?: ReactNode;
}) {
  return (
    <TooltipPrimitive.TooltipContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="tooltip-content"
      className={cnState(
        popupEnter,
        popupZoom,
        "isolate z-50 inline-flex w-fit max-w-xs items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm",
        className
      )}
      {...props}
    >
      {children}
      <TooltipPrimitive.TooltipArrow className="rounded-2xs bg-foreground fill-foreground z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 data-[side=bottom]:top-1 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5" />
    </TooltipPrimitive.TooltipContent>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent };
