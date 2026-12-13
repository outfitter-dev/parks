"use client";

import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator,
} from "@ui-sdk/react/radio";

import { choiceTarget } from "#internal/choice-target";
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
        choiceTarget,
        "group/radio-group-item peer flex aspect-square choice-box rounded-full group-has-[:focus-visible]/field-label:not-data-checked:border-input disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:aria-checked:border-selection data-checked:choice-on group-has-[:focus-visible]/field-label:data-checked:border-selection",
        className
      )}
      {...props}
    >
      <RadioIndicator
        data-slot="radio-group-indicator"
        className="flex size-4 items-center justify-center"
      >
        <span className="bg-selection-foreground absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" />
      </RadioIndicator>
    </RadioPrimitive>
  );
}

export { RadioGroup, RadioGroupItem };
export type { RadioGroupItemProps, RadioGroupProps };
