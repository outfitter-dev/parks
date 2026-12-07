"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import {
  header,
  headerAction,
  headerDescription,
  headerLead,
  headerMeta,
  headerTitle,
} from "#lib/header";
import { cnState } from "#lib/utils";

/*
 * Started from shadcn's Card (base flavour). Additions:
 *
 * - `variant`: `raised` (shadcn's look), `outline` (an edge, no shadow),
 *   `filled` (a panel fill, no edge) and `tray` (a muted well that holds
 *   other cards; cards inside it keep concentric corners).
 * - `size`: `sm`, `default`, `lg`. Every size goes through `frame`, so the
 *   radius follows the padding.
 * - `selected` (one primary ring) and hover feedback on the primary target.
 * - A card with no header, content or footer pads evenly on all sides.
 * - Content keeps the title's column: CardContent insets fields, choice
 *   cards, progress bars and bare inputs to it, and the card sets
 *   --text-offset for rows that sit straight in it.
 * - Header slots `CardLead` and `CardMeta`; `CardAction` takes several
 *   children. The header layout is shared with Dialog and Popover
 *   (#lib/header).
 */
const cardVariants = cva(
  "group/card frame text-card-foreground data-selected:ring-primary data-selected:hover:ring-primary *:[img:first-child]:rounded-t-frame *:[img:last-child]:rounded-b-frame [&:has([data-slot=card-target][data-stretch]:focus-visible):not(:has([data-slot=card]_[data-slot=card-target]:focus-visible))]:ring-focus-ring flex flex-col gap-(--frame-space) overflow-hidden py-(--frame-space) text-sm [--text-offset:calc(var(--frame-space)*(1+var(--inset-ratio)))] not-has-[>[data-slot^=card-]]:px-(--frame-space) has-data-[slot=card-footer]:pb-0 has-[[data-slot=card-target][data-stretch]]:relative has-[>img:first-child]:pt-0 data-selected:ring-2 data-[size=lg]:[--frame-pad:calc(var(--pad)*1.5)] data-[size=sm]:[--frame-pad:var(--frame-pad-sm)] [&:has([data-slot=card-target][data-stretch]:focus-visible):not(:has([data-slot=card]_[data-slot=card-target]:focus-visible))]:ring-2",
  {
    variants: {
      variant: {
        raised:
          "bg-card ring-border-muted [&:not([data-selected]):has([data-slot=card-target]:hover:not(:disabled)):not(:has([data-slot=card]_[data-slot=card-target]:hover))]:ring-border-strong shadow-(--shadow-frame) ring-1",
        outline:
          "bg-card ring-border [&:not([data-selected]):has([data-slot=card-target]:hover:not(:disabled)):not(:has([data-slot=card]_[data-slot=card-target]:hover))]:ring-border-strong ring-1",
        filled:
          "bg-panel-fill [&:has([data-slot=card-target]:hover:not(:disabled)):not(:has([data-slot=card]_[data-slot=card-target]:hover))]:bg-fill",
        tray: "bg-muted gap-(--frame-space) [--frame-pad:--spacing(1.5)] [--tray-radius:calc(var(--frame-radius)-var(--frame-space))] **:data-[slot=card]:rounded-[calc(var(--tray-radius)*var(--corner-scale))]",
      },
    },
    defaultVariants: {
      variant: "raised",
    },
  }
);

type CardProps = useRender.ComponentProps<"div"> &
  VariantProps<typeof cardVariants> & {
    size?: "sm" | "default" | "lg";
    /** The selected look uses the primary color. */
    selected?: boolean;
  };

/**
 * @example
 * <Card variant="outline" size="sm">
 *   <CardHeader>
 *     <CardTitle render={<h3 />}>
 *       <CardTarget render={<a href="/webhooks" />}>Webhook</CardTarget>
 *     </CardTitle>
 *     <CardDescription>Posts each event to a URL.</CardDescription>
 *   </CardHeader>
 * </Card>
 */
function Card({
  className,
  variant = "raised",
  size = "default",
  selected = false,
  render,
  ...props
}: CardProps) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      { className: cnState(cardVariants({ variant }), className) },
      props
    ),
    render,
    state: {
      slot: "card",
      variant,
      size,
      selected,
    },
  });
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cnState(
        header,
        "group/card-header @container/card-header card-header-compact rounded-t-frame px-(--frame-space) [.border-b]:pb-(--frame-space)",
        className
      )}
      {...props}
    />
  );
}

function CardLead({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-lead"
      className={cnState(
        headerLead,
        "me-1.5 *:corner-seat *:-ms-(--seat-nudge) *:-mt-(--seat-nudge)",
        className
      )}
      {...props}
    />
  );
}

function CardTitle({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        ...{ "data-slot": "card-title" },
        className: cnState(
          headerTitle,
          "px-inset text-base font-semibold group-data-[size=sm]/card:text-sm",
          className
        ),
      },
      props
    ),
    render,
  });
}

/** Use stretch only when the card contains no other controls. */
function CardTarget({
  className,
  render,
  stretch = false,
  ...props
}: useRender.ComponentProps<"button"> & { stretch?: boolean }) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        ...(!render && { type: "button" }),
        ...{
          "data-slot": "card-target",
          "data-stretch": stretch ? "" : undefined,
        },
        className: cnState(
          "rounded-xs text-inherit underline-offset-4 outline-focus-ring enabled:cursor-pointer enabled:hover:underline [a]:cursor-pointer [a]:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 data-stretch:after:absolute data-stretch:after:inset-0 data-stretch:after:rounded-[inherit] data-stretch:focus-visible:outline-none",
          className
        ),
      },
      props
    ),
    render,
  });
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cnState(
        headerDescription,
        "mt-0.5 px-inset text-sm",
        className
      )}
      {...props}
    />
  );
}

function CardMeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-meta"
      className={cnState(
        headerMeta,
        "pe-inset group-has-[>[data-slot=card-action]]/card-header:pe-0",
        className
      )}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cnState(
        headerAction,
        "ms-1 items-start gap-1 *:corner-seat *:-mt-(--seat-nudge) *:last:-me-(--seat-nudge)",
        className
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cnState(
        "px-(--corner-gap) [--radius:var(--field-radius)] [--text-offset:calc(var(--frame-space)*(1+var(--inset-ratio))-var(--corner-gap))] [&_:is([data-slot=field],[data-slot=field-label],[data-slot=progress],[data-slot=input],[data-slot=textarea],[data-slot=select-trigger],[data-slot=input-group]):not([data-slot=field]_*,[data-slot=field-label]_*,[data-slot=input-group]_*)]:mx-(--text-offset) [&_:is([data-slot=field],[data-slot=field-label],[data-slot=progress],[data-slot=input],[data-slot=textarea],[data-slot=select-trigger],[data-slot=input-group]):not([data-slot=field]_*,[data-slot=field-label]_*,[data-slot=input-group]_*)]:w-[calc(100%-2*var(--text-offset))]",
        className
      )}
      {...props}
    />
  );
}

const cardFooterAlignment = {
  start: "justify-start",
  end: "justify-end",
  between: "justify-between",
};

function CardFooter({
  className,
  align = "end",
  ...props
}: React.ComponentProps<"div"> & {
  align?: "start" | "end" | "between";
}) {
  return (
    <div
      data-slot="card-footer"
      data-align={align}
      className={cnState(
        "mt-auto flex items-end gap-1 rounded-b-frame *:corner-seat *:mb-(--seat) *:max-w-[calc(100%-2*var(--seat))] *:first:ms-(--seat) *:last:me-(--seat)",
        cardFooterAlignment[align],
        className
      )}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardLead,
  CardTitle,
  CardTarget,
  CardMeta,
  CardAction,
  CardDescription,
  CardContent,
  cardVariants,
  type CardProps,
};
