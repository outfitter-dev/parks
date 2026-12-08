"use client";

import { CloseIcon } from "@solar-icons/react/linear/close";
import * as DialogPrimitive from "@ui-sdk/react/dialog";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "#components/button";
import { header, headerDescription, headerTitle } from "#lib/header";
import {
  centeredDialogFrame,
  dialogBackdrop,
  dialogFooter,
  isolateOverlayEscape,
} from "#lib/overlay-frame";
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

/**
 * The corner close button of an overlay. Dialog and Sheet both render this one,
 * and each passes only where it sits.
 */
function DialogCloseButton({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.DialogClose>) {
  return (
    <DialogClose
      render={
        <Button
          variant="ghost"
          size="icon-sm"
          className={cnState("absolute", className)}
        />
      }
      {...props}
    >
      <CloseIcon aria-hidden="true" />
      <span className="sr-only">Close</span>
    </DialogClose>
  );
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
  onKeyDown,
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
        onKeyDown={isolateOverlayEscape(onKeyDown)}
      >
        {children}
        {showCloseButton && <DialogCloseButton className="top-2 right-2" />}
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
      className={cnState(dialogFooter, className)}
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
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
