"use client";

import {
  AvatarFallback as AvatarFallbackPrimitive,
  AvatarImage as AvatarImagePrimitive,
  Avatar as AvatarRoot,
} from "@ui-sdk/react/avatar";
import type { ComponentProps } from "react";

import { controlSizeByData } from "#lib/size";
import type { ControlSize } from "#lib/size";
import { isTone } from "#lib/tone";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

function Avatar({
  className,
  size = "default",
  ...props
}: ComponentProps<typeof AvatarRoot> & {
  /** The control size ladder: xs (24), sm (28), default (--control-h), lg (36) or xl (40px). */
  size?: ControlSize;
}) {
  return (
    <AvatarRoot
      data-slot="avatar"
      data-size={size}
      className={cnState(
        // parks-ignore dark-variant: blend modes cannot go through light-dark(), so the edge swaps darken for lighten here.
        `group/avatar relative flex size-(--size-h) shrink-0 rounded-full select-none [--corner-r:calc(var(--size-h)/2)] ${controlSizeByData} after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten`,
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
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs group-data-[size=xs]/avatar:text-xs",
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
        "group-data-[size=xl]/avatar:size-3.5 group-data-[size=xl]/avatar:[&>svg]:size-2.5",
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
        "relative flex size-(--control-h) shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-9 group-has-data-[size=sm]/avatar-group:size-7 group-has-data-[size=sm]/avatar-group:text-xs group-has-data-[size=xl]/avatar-group:size-10 group-has-data-[size=xs]/avatar-group:size-6 group-has-data-[size=xs]/avatar-group:text-xs [&>svg]:size-4 group-has-data-[size=xl]/avatar-group:[&>svg]:size-5 group-has-data-[size=xs]/avatar-group:[&>svg]:size-3.5",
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
