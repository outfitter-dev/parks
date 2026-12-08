"use client";

import { CheckCircleIcon } from "@solar-icons/react/bold/check-circle";
import { CloseCircleIcon } from "@solar-icons/react/bold/close-circle";
import { DangerTriangleIcon } from "@solar-icons/react/bold/danger-triangle";
import { InfoCircleIcon } from "@solar-icons/react/bold/info-circle";
import * as ToastPrimitive from "@ui-sdk/react/toast";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "#components/button";
import { CloseButton } from "#components/close-button";
import { Spinner } from "#components/spinner";
import { cnState } from "#lib/utils";

/*
 * Like Alert, a toast colours
 * only its glyph by type; the title stays neutral and the description muted.
 * UI SDK owns the queue, announcements and focus.
 */
const { toast, createToaster } = ToastPrimitive;

type ToastRegionProps = Omit<ToastPrimitive.ToastRegionProps, "side" | "align">;

function ToastRegion({ className, ...props }: ToastRegionProps) {
  return (
    <ToastPrimitive.ToastRegion
      side="bottom"
      align="end"
      className={cnState(
        "pointer-events-none fixed inset-x-4 bottom-[calc(--spacing(4)+var(--keyboard-inset,--spacing(0))+env(safe-area-inset-bottom,--spacing(0)))] z-50 m-0 mx-auto w-auto max-w-sm overflow-visible border-0 bg-transparent p-0 outline-none sm:inset-s-auto sm:mx-0 sm:w-full",
        className
      )}
      {...props}
    />
  );
}

function Toast({
  className,
  ...props
}: ComponentProps<typeof ToastPrimitive.Toast>) {
  return (
    <ToastPrimitive.Toast
      data-slot="toast"
      className={cnState(
        "group/toast pointer-events-auto absolute inset-e-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom rounded-lg border border-border-muted bg-popover text-popover-foreground shadow-md outline-none select-none focus-visible:focus-ring-sm",
        "[--gap:--spacing(3)] [--height:var(--toast-front-height,var(--toast-height))] [--swipe-x:var(--toast-swipe-x,--spacing(0))] [--swipe-y:var(--toast-swipe-y,--spacing(0))] [--offset-y:calc(var(--toast-offset,--spacing(0))*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--swipe-y))] [--peek:--spacing(3)] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]",
        "h-(--height) [transform:translateX(var(--swipe-x))_translateY(calc(var(--swipe-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] motion-safe:[transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms] data-swiping:transition-none",
        "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--swipe-x))_translateY(var(--offset-y))]",
        "data-starting-style:[transform:translateY(150%)]",
        "[&[data-ending-style]:not([data-swipe-direction])]:[transform:translateY(150%)]",
        "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--swipe-y)+150%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--swipe-x)-150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--swipe-x)+150%))_translateY(var(--offset-y))]",
        className
      )}
      {...props}
    />
  );
}

function ToastContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="toast-content"
      className={cnState(
        "flex h-full items-center gap-3 overflow-hidden p-4 motion-safe:transition-opacity motion-safe:duration-250 group-not-data-front/toast:opacity-0 group-data-expanded/toast:opacity-100",
        className
      )}
      {...props}
    />
  );
}

function ToastTitle({
  className,
  ...props
}: ComponentProps<typeof ToastPrimitive.ToastTitle>) {
  return (
    <ToastPrimitive.ToastTitle
      data-slot="toast-title"
      className={cnState("text-sm font-medium", className)}
      {...props}
    />
  );
}

function ToastDescription({
  className,
  ...props
}: ComponentProps<typeof ToastPrimitive.ToastDescription>) {
  return (
    <ToastPrimitive.ToastDescription
      data-slot="toast-description"
      className={cnState("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function ToastAction({
  className,
  render = (buttonProps) => (
    <Button
      variant="secondary"
      size="sm"
      {...buttonProps}
      render={typeof buttonProps.href === "string" ? <a /> : undefined}
    />
  ),
  ...props
}: ComponentProps<typeof ToastPrimitive.ToastAction>) {
  return (
    <ToastPrimitive.ToastAction
      data-slot="toast-action"
      render={render}
      className={cnState("shrink-0", className)}
      {...props}
    />
  );
}

function ToastClose({
  className,
  children,
  render = children ? (
    <Button variant="ghost" size="sm" />
  ) : (
    <CloseButton className="relative after:absolute after:-inset-2 after:content-['']" />
  ),
  ...props
}: ComponentProps<typeof ToastPrimitive.ToastClose>) {
  return (
    <ToastPrimitive.ToastClose
      data-slot="toast-close"
      aria-label={children ? undefined : "Close toast"}
      render={render}
      className={cnState(
        children &&
          "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </ToastPrimitive.ToastClose>
  );
}

const toastIcons: Record<string, ReactNode> = {
  success: <CheckCircleIcon className="text-success" aria-hidden="true" />,
  info: <InfoCircleIcon className="text-info" aria-hidden="true" />,
  warning: <DangerTriangleIcon className="text-warning" aria-hidden="true" />,
  error: <CloseCircleIcon className="text-destructive" aria-hidden="true" />,
  loading: <Spinner className="text-muted-foreground" />,
};

function ToastIcon({ type }: { type: string | undefined }) {
  const icon = type ? toastIcons[type] : undefined;
  if (!icon) {
    return null;
  }
  return (
    <span
      data-slot="toast-icon"
      className="shrink-0 self-start pt-0.5 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
    >
      {icon}
    </span>
  );
}

function Toaster(props: Omit<ToastRegionProps, "children">) {
  return (
    <ToastRegion {...props}>
      {(item) => (
        <Toast>
          <ToastContent>
            <ToastIcon type={item.type} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <ToastTitle />
              <ToastDescription />
            </div>
            <ToastAction />
            {item.dismissible !== false && (
              <ToastClose action={item.cancel?.onCancel}>
                {item.cancel?.label}
              </ToastClose>
            )}
          </ToastContent>
        </Toast>
      )}
    </ToastRegion>
  );
}

export {
  Toaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  createToaster,
  toast,
};
