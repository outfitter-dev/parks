import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea";
import type { ComponentProps } from "react";

import { cnState } from "#lib/utils";

type TextareaProps = ComponentProps<typeof TextareaPrimitive>;

function Textarea({ className, ...props }: TextareaProps) {
  return (
    <TextareaPrimitive
      data-slot="textarea"
      className={cnState(
        "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-field px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:bg-field-disabled disabled:opacity-50 aria-invalid:border-invalid-border aria-invalid:ring-3 aria-invalid:ring-invalid-ring md:text-sm",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
export type { TextareaProps };
