"use client";

import { CloseIcon } from "@solar-icons/react/linear/close";
import type { ComponentProps } from "react";

import { Button } from "#components/button";
import { cnState } from "#lib/utils";

/**
 * The shared small close and clear control: a ghost icon button with muted
 * chrome that strengthens on hover. Dialog, Sheet, icon-only ToastClose and
 * ComboboxClear all build on this piece. Badge dismiss stays separate because
 * it is sized from `--badge-h` inside the pill rather than the control scale.
 */
function CloseButton({
  className,
  variant = "ghost",
  size = "icon-sm",
  children,
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cnState(
        "shrink-0 text-muted-foreground hover:text-foreground",
        className
      )}
      {...props}
    >
      {children ?? <CloseIcon aria-hidden="true" />}
    </Button>
  );
}

export { CloseButton };
