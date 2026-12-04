"use client";

import * as CollapsiblePrimitive from "@ui-sdk/react/collapsible";
import type { ComponentProps } from "react";

function Collapsible({
  ...props
}: ComponentProps<typeof CollapsiblePrimitive.Collapsible>) {
  return (
    <CollapsiblePrimitive.Collapsible data-slot="collapsible" {...props} />
  );
}

function CollapsibleTrigger({
  ...props
}: ComponentProps<typeof CollapsiblePrimitive.CollapsibleTrigger>) {
  return (
    <CollapsiblePrimitive.CollapsibleTrigger
      data-slot="collapsible-trigger"
      {...props}
    />
  );
}

function CollapsibleContent({
  ...props
}: ComponentProps<typeof CollapsiblePrimitive.CollapsiblePanel>) {
  return <CollapsiblePrimitive.CollapsiblePanel {...props} />;
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
