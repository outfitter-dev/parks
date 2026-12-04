"use client";

import {
  AvatarFallback as AvatarFallbackPrimitive,
  AvatarImage as AvatarImagePrimitive,
  Avatar as AvatarRoot,
} from "@ui-sdk/react/avatar";
import type { ComponentProps } from "react";

import { isTone } from "#lib/tone";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

function Avatar({
  className,
  size = "default",
  ...props
}: ComponentProps<typeof AvatarRoot> & {
  size?: "xs" | "sm" | "default" | "lg";
}) {
  return (
    <AvatarRoot
      data-slot="avatar"
      data-size={size}
      className={cnState(
        // parks-ignore dark-variant: blend modes cannot go through light-dark(), so the edge swaps darken for lighten here.
        "group/avatar relative flex size-8 shrink-0 rounded-full select-none [--corner-r:--spacing(4)] data-[size=lg]:[--corner-r:--spacing(5)] data-[size=sm]:[--corner-r:--spacing(3)] data-[size=xs]:[--corner-r:--spacing(2.5)] after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 data-[size=xs]:size-5 dark:after:mix-blend-lighten",
        className
      )}
      {...props}
    />
  );
}

function AvatarImage({
  className,
  ...props
}: ComponentProps<typeof AvatarImagePrimitive>) {
  return (
    <AvatarImagePrimitive
      data-slot="avatar-image"
      className={cnState(
        "aspect-square size-full rounded-full object-cover",
        className
      )}
      {...props}
    />
  );
}

function AvatarFallback({
  className,
  ...props
}: ComponentProps<typeof AvatarFallbackPrimitive>) {
  return (
    <AvatarFallbackPrimitive
      data-slot="avatar-fallback"
      className={cnState(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs",
        className
      )}
      {...props}
    />
  );
}

/**
 * A status mark on an avatar's corner. `tone` colours it like StatusDot and
 * Badge (see #lib/tone); neutral keeps shadcn's primary fill.
 *
 * @example
 * <AvatarBadge tone="success" />
 */
function AvatarBadge({
  className,
  tone,
  ...props
}: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      data-slot="avatar-badge"
      data-tone={isTone(tone) ? tone : "neutral"}
      className={cnState(
        "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-tone text-tone-contrast bg-blend-color ring-2 ring-background select-none",
        "group-data-[size=xs]/avatar:size-1.5 group-data-[size=xs]/avatar:[&>svg]:hidden group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className
      )}
      {...props}
    />
  );
}

function AvatarGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cnState(
        "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className
      )}
      {...props}
    />
  );
}

function AvatarGroupCount({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cnState(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className
      )}
      {...props}
    />
  );
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
};
