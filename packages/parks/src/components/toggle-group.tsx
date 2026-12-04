"use client";

import {
  Toggle as TogglePrimitive,
  ToggleGroup as ToggleGroupPrimitive,
} from "@ui-sdk/react/toggle";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import type { buttonVariants } from "#components/button";
import { toggleVariants } from "#components/toggle";
import type { ToggleVariant } from "#components/toggle";
import { segmentItem, segmentTrack } from "#lib/segment";
import type { ControlSize } from "#lib/size";
import { cnState } from "#lib/utils";

/*
 * Two looks, from shadcn's ToggleGroup:
 *
 * - `segmented` (the default) is the one segmented control (#lib/segment):
 *   a track whose pressed segment is raised, drawn the same as TabsList.
 *   Use it to switch a filter or a view when there is no panel to show;
 *   use Tabs when each choice shows its own panel.
 * - `ghost`, `outline` and `secondary` are a row of separate Toggles,
 *   `spacing` apart, for a toolbar.
 *
 * `size` is the control scale (xs, sm, default, lg, xl); a row of separate
 * toggles also takes the icon sizes.
 */
type ToggleGroupVariant = "segmented" | ToggleVariant;

type ToggleGroupStyle = {
  variant: ToggleGroupVariant;
  /** The control scale; separate toggles also take the icon sizes. */
  size: ControlSize | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl";
  shape?: VariantProps<typeof buttonVariants>["shape"];
};

const ToggleGroupContext = React.createContext<ToggleGroupStyle>({
  variant: "segmented",
  size: "default",
});

type ToggleGroupProps<T extends string = string> = React.ComponentProps<
  typeof ToggleGroupPrimitive<T>
> &
  Partial<ToggleGroupStyle> & {
    /** Gap between separate toggles, in spacing steps. The segmented look ignores it. */
    spacing?: number;
  };

function ToggleGroup<T extends string>({
  className,
  variant = "segmented",
  size = "default",
  shape,
  spacing = 1,
  orientation = "horizontal",
  style,
  children,
  ...props
}: ToggleGroupProps<T>) {
  const segmented = variant === "segmented";
  const groupStyle: React.CSSProperties & { "--gap"?: number } = segmented
    ? { ...style }
    : { ...style, "--gap": spacing };
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-orientation={orientation}
      orientation={orientation}
      style={groupStyle}
      className={cnState(
        segmented
          ? `${segmentTrack} data-[orientation=vertical]:h-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch`
          : "flex w-fit items-center gap-[--spacing(var(--gap))] data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        className
      )}
      {...props}
    >
      {(state) => (
        <ToggleGroupContext.Provider value={{ variant, size, shape }}>
          {typeof children === "function" ? children(state) : children}
        </ToggleGroupContext.Provider>
      )}
    </ToggleGroupPrimitive>
  );
}

type ToggleGroupItemProps = Omit<
  React.ComponentProps<typeof TogglePrimitive>,
  "value" | "pressed" | "defaultPressed"
> & { value: string };

function ToggleGroupItem({ className, ...props }: ToggleGroupItemProps) {
  const { variant, size, shape } = React.useContext(ToggleGroupContext);
  const segmented = variant === "segmented";
  return (
    <TogglePrimitive
      data-variant={variant}
      className={cnState(
        segmented
          ? `${segmentItem} data-[orientation=vertical]:h-[calc(var(--size-h)-2*var(--spacing)*0.75)] data-[orientation=vertical]:flex-none`
          : toggleVariants({ variant, size, shape }),
        "focus-visible:z-10",
        className
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
export type { ToggleGroupItemProps, ToggleGroupProps, ToggleGroupVariant };
