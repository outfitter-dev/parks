"use client";

import { CloseIcon } from "@solar-icons/react/linear/close";
import * as SheetPrimitive from "@ui-sdk/react/dialog";
import * as React from "react";

import { Button } from "#components/button";
import { cnState } from "#lib/utils";

// Drawer owns its edge at the root; Sheet keeps the existing content-side contract.
const Sheet = SheetPrimitive.Dialog;

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogTrigger>) {
  return <SheetPrimitive.DialogTrigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogClose>) {
  return <SheetPrimitive.DialogClose data-slot="sheet-close" {...props} />;
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogBackdrop>) {
  return (
    <SheetPrimitive.DialogBackdrop
      data-slot="sheet-overlay"
      className={cnState(
        "fixed inset-0 z-50 bg-overlay transition-opacity duration-150 data-closed:opacity-0 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: Omit<
  React.ComponentProps<typeof SheetPrimitive.DialogContent>,
  "children"
> & {
  children?: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
}) {
  return (
    <>
      <SheetOverlay />
      <SheetPrimitive.DialogContent
        data-slot="sheet-content"
        data-side={side}
        className={cnState(
          "fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-closed:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-closed:translate-y-10 data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-closed:-translate-x-10 data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-closed:translate-x-10 data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-closed:-translate-y-10 data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.DialogClose
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3"
                size="icon-sm"
              />
            }
          >
            <CloseIcon aria-hidden="true" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.DialogClose>
        )}
      </SheetPrimitive.DialogContent>
    </>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cnState("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cnState("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogTitle>) {
  return (
    <SheetPrimitive.DialogTitle
      data-slot="sheet-title"
      className={cnState("text-base font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogDescription>) {
  return (
    <SheetPrimitive.DialogDescription
      data-slot="sheet-description"
      className={cnState("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
