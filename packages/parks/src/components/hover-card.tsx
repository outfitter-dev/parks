"use client";

import * as HoverCardPrimitive from "@ui-sdk/react/hover-card";
import type { ComponentProps } from "react";

import { floatingPanel, isolateOverlayEscape } from "#lib/overlay-frame";
import { cnState } from "#lib/utils";

const HoverCard = HoverCardPrimitive.HoverCard;

function HoverCardTrigger(
  props: ComponentProps<typeof HoverCardPrimitive.HoverCardTrigger>
) {
  return (
    <HoverCardPrimitive.HoverCardTrigger
      data-slot="hover-card-trigger"
      {...props}
    />
  );
}

function HoverCardContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 4,
  onKeyDown,
  ...props
}: ComponentProps<typeof HoverCardPrimitive.HoverCardContent>) {
  return (
    <HoverCardPrimitive.HoverCardContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="hover-card-content"
      className={cnState(
        floatingPanel,
        "w-64 rounded-lg p-2.5 text-sm shadow-md data-open:zoom-in-95 data-closed:zoom-out-95",
        className
      )}
      {...props}
      onKeyDown={isolateOverlayEscape(onKeyDown)}
    />
  );
}

export { HoverCard, HoverCardTrigger, HoverCardContent };
