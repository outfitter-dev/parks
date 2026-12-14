"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import { Switch } from "@outfitter/parks/components/switch";
import { cn } from "@outfitter/parks/lib/utils";
import type { ReactNode } from "react";

import type { Mode } from "./model";

/** A themed region: the inspector's CSS for `scope` applies inside it. */
export function ScopePanel({
  scope,
  mode,
  title,
  className,
  children,
}: {
  scope: string;
  mode: Mode;
  title?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-inspector-scope={`${scope}-${mode}`}
      className={cn(
        mode,
        "bg-background text-foreground ring-border-muted grid min-w-0 content-start gap-3 rounded-lg p-3 ring-1",
        className
      )}
    >
      {title ? (
        <p className="text-muted-foreground text-xs font-medium">{title}</p>
      ) : null}
      {children}
    </div>
  );
}

/** Components whose colours come from the brand and primary roles. */
export function ComponentSample({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2" data-preview={id}>
      <Button type="button" tone="brand" data-preview-button="">
        Continue
      </Button>
      <Button type="button">Save</Button>
      <Button type="button" tone="brand" variant="tint">
        Map
      </Button>
      <Badge tone="brand">Ranger pick</Badge>
      <Badge tone="brand" variant="solid">
        Open
      </Badge>
      <Switch defaultChecked aria-label={`Trail alerts, ${id}`} />
    </div>
  );
}
