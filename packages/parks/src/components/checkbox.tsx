"use client";

import { CheckIcon } from "@solar-icons/react/linear/check";
import { MinusIcon } from "@solar-icons/react/linear/minus";
import {
  Checkbox as CheckboxPrimitive,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";

import { cnState } from "#lib/utils";

type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive>;

function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive
      data-slot="checkbox"
      className={cnState(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-xs border border-input bg-field transition-colors outline-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-invalid-border aria-invalid:ring-3 aria-invalid:ring-invalid-ring aria-invalid:aria-checked:border-selection data-checked:border-selection data-checked:bg-primary data-checked:text-primary-foreground data-indeterminate:border-selection data-indeterminate:bg-primary data-indeterminate:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-selection",
        className
      )}
      {...props}
    >
      <CheckboxIndicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
      >
        {({ indeterminate }) => (indeterminate ? <MinusIcon /> : <CheckIcon />)}
      </CheckboxIndicator>
    </CheckboxPrimitive>
  );
}

export { Checkbox };
export type { CheckboxProps };
