"use client";

import { CloseIcon } from "@solar-icons/react/linear/close";
import * as DialogPrimitive from "@ui-sdk/react/dialog";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "#components/button";
import { header, headerDescription, headerTitle } from "#lib/header";
import { centeredDialogFrame, dialogBackdrop } from "#lib/overlay-frame";
import { cnState } from "#lib/utils";

const Dialog = DialogPrimitive.Dialog;

function DialogTrigger(
  props: ComponentProps<typeof DialogPrimitive.DialogTrigger>
) {
  return (
    <DialogPrimitive.DialogTrigger data-slot="dialog-trigger" {...props} />
  );
}

function DialogClose(
  props: ComponentProps<typeof DialogPrimitive.DialogClose>
) {
  return <DialogPrimitive.DialogClose data-slot="dialog-close" {...props} />;
}

function DialogBackdrop({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogBackdrop>) {
  return (
    <DialogPrimitive.DialogBackdrop
      data-slot="dialog-backdrop"
      className={cnState(dialogBackdrop, className)}
      {...props}
    />
  );
}

function DialogContent<Payload>({
  className,
  children,
  showCloseButton = true,
  ...props
}: Omit<
  ComponentProps<typeof DialogPrimitive.DialogContent<Payload>>,
  "children"
> & {
  children?: ReactNode;
  showCloseButton?: boolean;
}) {
  return (
    <>
      <DialogBackdrop />
      <DialogPrimitive.DialogContent
        data-slot="dialog-content"
        className={cnState(
          centeredDialogFrame,
          "max-w-[calc(100%_-_--spacing(8))] text-sm sm:max-w-sm",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogClose
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-2 right-2"
                size="icon-sm"
              />
            }
          >
            <CloseIcon aria-hidden="true" />
            <span className="sr-only">Close</span>
          </DialogClose>
        )}
      </DialogPrimitive.DialogContent>
    </>
  );
}

function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cnState(header, className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cnState(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-fill-subtle p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogClose render={<Button variant="secondary" />}>Close</DialogClose>
      )}
    </div>
  );
}

function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogTitle>) {
  return (
    <DialogPrimitive.DialogTitle
      data-slot="dialog-title"
      className={cnState(headerTitle, "text-base font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogDescription>) {
  return (
    <DialogPrimitive.DialogDescription
      data-slot="dialog-description"
      className={cnState(
        headerDescription,
        "text-sm *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
