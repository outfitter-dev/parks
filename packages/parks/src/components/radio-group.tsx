"use client";

import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator,
} from "@ui-sdk/react/radio";

import { cnState } from "#lib/utils";

type RadioGroupProps<T extends string = string> = React.ComponentProps<
  typeof RadioGroupPrimitive<T>
>;
type RadioGroupItemProps = React.ComponentProps<typeof RadioPrimitive>;

function RadioGroup<T extends string = string>({
  className,
  ...props
}: RadioGroupProps<T>) {
  return (
    <RadioGroupPrimitive<T>
      data-slot="radio-group"
      className={cnState("grid w-full gap-2", className)}
      {...props}
    />
  );
}

function RadioGroupItem({ className, ...props }: RadioGroupItemProps) {
  return (
    <RadioPrimitive
      data-slot="radio-group-item"
      className={cnState(
        "group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-input bg-field outline-none group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-invalid-border aria-invalid:ring-3 aria-invalid:ring-invalid-ring aria-invalid:aria-checked:border-selection data-checked:border-selection data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-selection",
        className
      )}
      {...props}
    >
      <RadioIndicator
        data-slot="radio-group-indicator"
        className="flex size-4 items-center justify-center"
      >
        <span className="bg-primary-foreground absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" />
      </RadioIndicator>
    </RadioPrimitive>
  );
}

export { RadioGroup, RadioGroupItem };
export type { RadioGroupItemProps, RadioGroupProps };
