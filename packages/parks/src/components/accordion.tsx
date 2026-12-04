"use client";

import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import * as AccordionPrimitive from "@ui-sdk/react/accordion";
import type { ComponentProps, KeyboardEvent, ReactNode } from "react";

import { cnState } from "#lib/utils";

function moveAccordionFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End") ||
    !(event.target instanceof HTMLElement)
  ) {
    return;
  }
  const root = event.currentTarget;
  const triggerSelector = '[data-slot="accordion-trigger"]';
  const rootSelector = '[data-slot="accordion"]';
  const triggers = [
    ...root.querySelectorAll<HTMLElement>(
      `${triggerSelector}:not([data-disabled], :disabled)`
    ),
  ].filter((trigger) => trigger.closest(rootSelector) === root);
  const index = triggers.indexOf(event.target);
  if (index === -1) {
    return;
  }
  let next: number;
  switch (event.key) {
    case "Home": {
      next = 0;
      break;
    }
    case "End": {
      next = triggers.length - 1;
      break;
    }
    case "ArrowDown": {
      next = (index + 1) % triggers.length;
      break;
    }
    default: {
      next = (index - 1 + triggers.length) % triggers.length;
    }
  }
  event.preventDefault();
  triggers[next]?.focus();
}

function Accordion<Value extends string>({
  className,
  onKeyDown,
  ...props
}: Parameters<typeof AccordionPrimitive.Accordion<Value>>[0]) {
  return (
    <AccordionPrimitive.Accordion
      data-slot="accordion"
      className={cnState("flex w-full flex-col", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        // SDK beta.24 handles toggling, but not arrow or boundary focus.
        moveAccordionFocus(event);
      }}
      {...props}
    />
  );
}

function AccordionItem({
  className,
  ...props
}: ComponentProps<typeof AccordionPrimitive.AccordionItem>) {
  return (
    <AccordionPrimitive.AccordionItem
      data-slot="accordion-item"
      className={cnState("not-last:border-b", className)}
      {...props}
    />
  );
}

function AccordionHeader({
  className,
  ...props
}: ComponentProps<typeof AccordionPrimitive.AccordionHeader>) {
  return (
    <AccordionPrimitive.AccordionHeader
      data-slot="accordion-header"
      className={cnState("flex", className)}
      {...props}
    />
  );
}

function AccordionTrigger({
  className,
  children,
  ...props
}: Omit<
  ComponentProps<typeof AccordionPrimitive.AccordionTrigger>,
  "children"
> & {
  children?: ReactNode;
}) {
  return (
    <AccordionPrimitive.AccordionTrigger
      data-slot="accordion-trigger"
      className={cnState(
        "group/accordion-trigger relative flex flex-1 items-start justify-between rounded-lg border border-transparent py-2.5 text-start text-sm font-medium transition-all outline-none hover:underline focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus-ring focus-visible:after:border-ring aria-disabled:pointer-events-none aria-disabled:opacity-50 **:data-[slot=accordion-trigger-icon]:ms-auto **:data-[slot=accordion-trigger-icon]:mt-0.5 **:data-[slot=accordion-trigger-icon]:size-4 **:data-[slot=accordion-trigger-icon]:text-muted-foreground",
        className
      )}
      {...props}
    >
      {children}
      <AltArrowDownIcon
        data-slot="accordion-trigger-icon"
        className="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden"
      />
      <AltArrowUpIcon
        data-slot="accordion-trigger-icon"
        className="pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline"
      />
    </AccordionPrimitive.AccordionTrigger>
  );
}

function AccordionContent({
  className,
  children,
  ...props
}: Omit<
  ComponentProps<typeof AccordionPrimitive.AccordionPanel>,
  "children"
> & {
  children?: ReactNode;
}) {
  return (
    <AccordionPrimitive.AccordionPanel
      className={cnState(
        "h-(--accordion-panel-height,auto) overflow-hidden text-sm motion-safe:transition-[height] motion-safe:duration-200 data-ending-style:h-0 data-starting-style:h-0",
        className
      )}
      {...props}
    >
      <div className="[&_a]:hover:text-foreground pb-2.5 [&_a]:underline [&_a]:underline-offset-3 [&_p:not(:last-child)]:mb-4">
        {children}
      </div>
    </AccordionPrimitive.AccordionPanel>
  );
}

export {
  Accordion,
  AccordionItem,
  AccordionHeader,
  AccordionTrigger,
  AccordionContent,
};
