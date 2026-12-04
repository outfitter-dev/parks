"use client";

import { Toggle as TogglePrimitive } from "@ui-sdk/react/toggle";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { buttonVariants } from "#components/button";
import { cnState } from "#lib/utils";

/*
 * A Toggle is a Button that stays pressed. It takes Button's sizes
 * (including the icon sizes), `shape` and neutral emphasis variants, and
 * adds one pressed look: a filled background and full-strength text, the
 * same fill a selected row uses. The SDK marks the pressed state with
 * `data-pressed` and `aria-pressed`.
 */
type ToggleVariant = "default" | "ghost" | "outline" | "secondary";

function toggleEmphasis(variant: ToggleVariant | null | undefined) {
  return !variant || variant === "default" ? "ghost" : variant;
}

const pressed =
  "aria-disabled:opacity-50 data-pressed:bg-fill data-pressed:text-foreground data-pressed:hover:bg-fill-strong data-[variant=outline]:data-pressed:border-border-strong";

function toggleVariants({
  variant,
  size,
  shape,
  density,
}: {
  variant?: ToggleVariant | null;
  size?: VariantProps<typeof buttonVariants>["size"];
  shape?: VariantProps<typeof buttonVariants>["shape"];
  density?: VariantProps<typeof buttonVariants>["density"];
} = {}) {
  return cnState(
    buttonVariants({ variant: toggleEmphasis(variant), size, shape, density }),
    pressed,
    undefined
  );
}

type ToggleProps = ComponentProps<typeof TogglePrimitive> &
  Omit<VariantProps<typeof buttonVariants>, "variant"> & {
    /** Emphasis: ghost (default), outline or secondary. */
    variant?: ToggleVariant | null;
  };

function Toggle({
  className,
  variant = "ghost",
  size = "default",
  shape = "pill",
  density = "default",
  ...props
}: ToggleProps) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      data-tone="neutral"
      data-variant={toggleEmphasis(variant)}
      className={cnState(
        toggleVariants({ variant, size, shape, density }),
        className
      )}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
export type { ToggleProps, ToggleVariant };
