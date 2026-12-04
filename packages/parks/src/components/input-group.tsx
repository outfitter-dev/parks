"use client";

import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { Button } from "#components/button";
import { Input } from "#components/input";
import { Textarea } from "#components/textarea";
import { cnState } from "#lib/utils";

const InputGroupControlContext = React.createContext<React.RefObject<
  HTMLInputElement | HTMLTextAreaElement | null
> | null>(null);

function useControlRef<T extends HTMLInputElement | HTMLTextAreaElement>(
  ref: React.Ref<T> | undefined
) {
  const control = React.useContext(InputGroupControlContext);

  return React.useCallback(
    (element: T | null) => {
      if (control) {
        control.current = element;
      }
      const cleanup = typeof ref === "function" ? ref(element) : undefined;
      if (ref && typeof ref !== "function") {
        ref.current = element;
      }
      return () => {
        if (control?.current === element) {
          control.current = null;
        }
        if (typeof cleanup === "function") {
          cleanup();
        } else if (typeof ref === "function") {
          ref(null);
        } else if (ref) {
          ref.current = null;
        }
      };
    },
    [control, ref]
  );
}

function InputGroup({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const control = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  return (
    <InputGroupControlContext.Provider value={control}>
      <div
        data-slot="input-group"
        role="group"
        className={cnState(
          "group/input-group relative flex h-(--control-h) w-full min-w-0 items-center rounded-lg border border-input bg-field transition-colors outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-field-disabled has-disabled:opacity-50 has-[[data-input-group-control]:focus-visible]:border-ring has-[[data-input-group-control]:focus-visible]:ring-3 has-[[data-input-group-control]:focus-visible]:ring-focus-ring has-[[data-slot][aria-invalid=true]]:border-invalid-border has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-invalid-ring has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </InputGroupControlContext.Provider>
  );
}

const inputGroupAddonVariants = cva(
  "text-muted-foreground flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-medium select-none group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-sm [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-2 has-[>button]:-ml-1 has-[>kbd]:-ml-0.5",
        "inline-end": "order-last pr-2 has-[>button]:-mr-1 has-[>kbd]:-mr-0.5",
        "block-start":
          "order-first w-full justify-start px-2.5 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2",
        "block-end":
          "order-last w-full justify-start px-2.5 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
);

function InputGroupAddon({
  className,
  align = "inline-start",
  onClick,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  const control = React.useContext(InputGroupControlContext);

  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cnState(inputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || !(e.target instanceof Element)) {
          return;
        }
        const action = e.target.closest(
          "button, a[href], input, textarea, select, label, [role=button], [tabindex], [contenteditable]"
        );
        if (!action || !e.currentTarget.contains(action)) {
          const input =
            control?.current ??
            e.currentTarget
              .closest('[data-slot="input-group"]')
              ?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
                ":scope > [data-input-group-control]"
              );
          input?.focus();
        }
      }}
      {...props}
    />
  );
}

const inputGroupButtonVariants = cva(
  "flex items-center gap-2 text-sm shadow-none",
  {
    variants: {
      size: {
        xs: "h-6 gap-1 rounded-md px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
        sm: "",
        "icon-xs": "size-6 rounded-md p-0 has-[>svg]:p-0",
        "icon-sm": "size-8 p-0 has-[>svg]:p-0",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  }
);

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof inputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset";
  }) {
  return (
    <Button
      type={type}
      data-size={size}
      size={size ?? "xs"}
      variant={variant}
      className={cnState(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cnState(
        "flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

function InputGroupInput({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof Input>) {
  const controlRef = useControlRef(ref);
  return (
    <Input
      ref={controlRef}
      data-input-group-control=""
      className={cnState(
        "h-full flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0",
        className
      )}
      {...props}
    />
  );
}

function InputGroupTextarea({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof Textarea>) {
  const controlRef = useControlRef(ref);
  return (
    <Textarea
      ref={controlRef}
      data-input-group-control=""
      className={cnState(
        "flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0",
        className
      )}
      {...props}
    />
  );
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
};
