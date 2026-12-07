"use client";

import { MinusIcon } from "@solar-icons/react/linear/minus";
import {
  OTPInput,
  OTPInputGroup,
  OTPInputSeparator,
  OTPInputSlot,
} from "@ui-sdk/react/otp-input";
import type { ComponentProps } from "react";

import { cnState } from "#lib/utils";

type InputOTPProps = ComponentProps<typeof OTPInput>;

function InputOTP({ className, ...props }: InputOTPProps) {
  return (
    <OTPInput
      className={cnState(
        "group/input-otp flex w-fit items-center data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

function InputOTPGroup({
  className,
  ...props
}: ComponentProps<typeof OTPInputGroup>) {
  return (
    <OTPInputGroup
      className={cnState("flex items-center rounded-lg", className)}
      {...props}
    />
  );
}

function InputOTPSlot({
  className,
  children,
  ...props
}: ComponentProps<typeof OTPInputSlot>) {
  return (
    <OTPInputSlot
      className={cnState(
        "relative flex size-(--control-h) items-center justify-center border-y border-r border-input bg-field text-sm transition-all outline-none select-none first:rounded-l-lg first:border-l last:rounded-r-lg data-active:z-10 data-active:border-ring data-active:ring-3 data-active:ring-focus-ring group-has-aria-invalid/input-otp:border-invalid-border group-has-aria-invalid/input-otp:data-active:ring-invalid-ring",
        className
      )}
      {...props}
    >
      {children ??
        (({ char, hasFakeCaret }) => (
          <>
            {char}
            {hasFakeCaret && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="animate-caret-blink bg-foreground h-4 w-px duration-1000" />
              </div>
            )}
          </>
        ))}
    </OTPInputSlot>
  );
}

function InputOTPSeparator({
  className,
  children = <MinusIcon />,
  ...props
}: ComponentProps<typeof OTPInputSeparator>) {
  return (
    <OTPInputSeparator
      className={cnState(
        "flex items-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
    </OTPInputSeparator>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
export type { InputOTPProps };
