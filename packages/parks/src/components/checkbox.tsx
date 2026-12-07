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
        "peer relative flex choice-box items-center justify-center rounded-xs transition-colors outline-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:focus-visible:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:invalid-ring aria-invalid:aria-checked:border-selection data-checked:choice-on data-indeterminate:choice-on group-has-[:focus-visible]/field-label:data-checked:border-selection",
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
