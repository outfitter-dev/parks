"use client";

import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { MenuDotsIcon } from "@solar-icons/react/linear/menu-dots";
import * as PaginationPrimitive from "@ui-sdk/react/pagination";
import * as React from "react";

import { buttonVariants } from "#components/button";
import type { ButtonProps } from "#components/button";
import { cnState } from "#lib/utils";

function Pagination({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.Pagination>) {
  return (
    <PaginationPrimitive.Pagination
      aria-label="pagination"
      data-slot="pagination"
      className={cnState("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationList>) {
  return (
    <PaginationPrimitive.PaginationList
      className={cnState("flex items-center gap-0.5", className)}
      {...props}
    />
  );
}

function PaginationItem({
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationItem>) {
  return (
    <PaginationPrimitive.PaginationItem
      data-slot="pagination-item"
      {...props}
    />
  );
}

const disabledPage =
  "aria-disabled:pointer-events-none aria-disabled:opacity-50";

type PaginationLinkProps = React.ComponentProps<
  typeof PaginationPrimitive.PaginationLink
> &
  Pick<ButtonProps, "size">;

function PaginationLink({
  className,
  size = "icon",
  ...props
}: PaginationLinkProps) {
  return (
    <PaginationPrimitive.PaginationLink
      data-slot="pagination-link"
      data-tone="neutral"
      className={(state) =>
        cnState(
          buttonVariants({
            variant: state.current ? "secondary" : "ghost",
            size,
          }),
          disabledPage,
          typeof className === "function" ? className(state) : className
        )
      }
      {...props}
    />
  );
}

function PaginationPrevious({
  className,
  size = "default",
  text = "Previous",
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationPrevious> &
  Pick<ButtonProps, "size"> & {
    text?: string;
  }) {
  return (
    <PaginationPrimitive.PaginationPrevious
      aria-label="Go to previous page"
      data-slot="pagination-previous"
      data-tone="neutral"
      className={cnState(
        buttonVariants({ variant: "ghost", size }),
        disabledPage,
        "ps-1.5!",
        className
      )}
      {...props}
    >
      <AltArrowLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
      <span className="hidden sm:block">{text}</span>
    </PaginationPrimitive.PaginationPrevious>
  );
}

function PaginationNext({
  className,
  size = "default",
  text = "Next",
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationNext> &
  Pick<ButtonProps, "size"> & {
    text?: string;
  }) {
  return (
    <PaginationPrimitive.PaginationNext
      aria-label="Go to next page"
      data-slot="pagination-next"
      data-tone="neutral"
      className={cnState(
        buttonVariants({ variant: "ghost", size }),
        disabledPage,
        "pe-1.5!",
        className
      )}
      {...props}
    >
      <span className="hidden sm:block">{text}</span>
      <AltArrowRightIcon data-icon="inline-end" className="rtl:rotate-180" />
    </PaginationPrimitive.PaginationNext>
  );
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationEllipsis>) {
  return (
    <PaginationPrimitive.PaginationEllipsis
      data-slot="pagination-ellipsis"
      className={cnState(
        "flex size-(--control-h) items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <MenuDotsIcon />
    </PaginationPrimitive.PaginationEllipsis>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
