"use client";

import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import type { ComponentProps } from "react";

import { choiceTarget } from "#internal/choice-target";
import { cnState } from "#lib/utils";

type SwitchProps = ComponentProps<typeof SwitchPrimitive> & {
  size?: "sm" | "default";
};

function Switch({ className, size = "default", ...props }: SwitchProps) {
  return (
    <SwitchPrimitive
      data-slot="switch"
      data-size={size}
      className={cnState(
        choiceTarget,
        "peer group/switch inline-flex shrink-0 items-center rounded-full border not-focus-visible:not-aria-invalid:border-transparent transition-all group-has-[:focus-visible]/field-label:border-transparent data-[size=default]:h-4.5 data-[size=default]:w-8 data-[size=sm]:h-3.5 data-[size=sm]:w-6 data-checked:bg-selection data-unchecked:bg-switch-track data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchThumb
        data-slot="switch-thumb"
        className="bg-switch-thumb data-checked:bg-switch-thumb-on pointer-events-none mx-px block rounded-full ring-0 transition-transform group-data-[size=default]/switch:size-3.5 group-data-[size=sm]/switch:size-2.5 group-data-[size=default]/switch:data-checked:translate-x-full group-data-[size=sm]/switch:data-checked:translate-x-full group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0"
      />
    </SwitchPrimitive>
  );
}

export { Switch };
export type { SwitchProps };
