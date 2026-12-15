"use client";

import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "#components/input-group";
import { cnState } from "#lib/utils";

/** A controlled draft. The caller owns mentions, persistence, errors and clearing after success. */
type MessageComposerProps = Omit<ComponentProps<"form">, "children"> & {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  pending?: boolean;
  disabled?: boolean;
  /** Mention suggestions or attachment controls, with their own accessible names. */
  actions?: ReactNode;
  children?: ReactNode;
};

function MessageComposer({
  value,
  onValueChange,
  label,
  pending = false,
  disabled = false,
  actions,
  children,
  onSubmit,
  className,
  ...props
}: MessageComposerProps) {
  const hint = useId();
  const blocked = pending || disabled;
  return (
    <form
      {...props}
      data-slot="message-composer"
      className={cnState("flex flex-col gap-2", className)}
      onSubmit={(event) => {
        if (blocked || !value.trim()) {
          event.preventDefault();
          return;
        }
        event.currentTarget.querySelector("textarea")?.focus();
        onSubmit?.(event);
      }}
    >
      <InputGroup>
        <InputGroupTextarea
          aria-label={label}
          placeholder={label}
          aria-describedby={hint}
          value={value}
          onValueChange={onValueChange}
          readOnly={blocked}
          rows={2}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              (event.metaKey || event.ctrlKey) &&
              !event.nativeEvent.isComposing &&
              !event.repeat
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <InputGroupAddon align="block-end">
          {actions}
          <InputGroupButton
            type="submit"
            variant="solid"
            disabled={blocked || !value.trim()}
            className="ms-auto"
          >
            {pending ? "Sending…" : "Send"}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <span id={hint} className="text-muted-foreground text-xs">
        Command or Control + Enter to send. Enter adds a line.
      </span>
      {children}
    </form>
  );
}

export { MessageComposer };
export type { MessageComposerProps };
