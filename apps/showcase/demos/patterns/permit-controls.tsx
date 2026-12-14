"use client";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@outfitter/parks/components/alert";
import { Button } from "@outfitter/parks/components/button";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@outfitter/parks/components/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import { DangerTriangleIcon } from "@solar-icons/react/linear/danger-triangle";
import type { Ref } from "react";

import {
  filters,
  isFilter,
  isSort,
  permitCount,
  sorts,
  verbs,
} from "./permit-state";
import type { Action, Filter, SortKey } from "./permit-state";

export function FilterBar({
  query,
  filter,
  sort,
  searchRef,
  onQuery,
  onFilter,
  onSort,
}: {
  query: string;
  filter: Filter;
  sort: SortKey;
  searchRef: Ref<HTMLInputElement>;
  onQuery: (query: string) => void;
  onFilter: (filter: Filter) => void;
  onSort: (sort: SortKey) => void;
}) {
  return (
    <div data-zone="toolbar" className="flex flex-wrap items-end gap-3">
      <Field className="w-full @lg:w-48">
        <FieldLabel>Search permits</FieldLabel>
        <Input
          ref={searchRef}
          size="sm"
          value={query}
          onValueChange={onQuery}
        />
      </Field>
      <ToggleGroup
        aria-label="Permit status"
        size="sm"
        deselectable={false}
        value={[filter]}
        onValueChange={([next]) => {
          if (isFilter(next)) {
            onFilter(next);
          }
        }}
      >
        {filters.map((item) => (
          <ToggleGroupItem key={item} value={item}>
            {item}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Field className="w-auto">
        <FieldLabel>Sort by</FieldLabel>
        <Select
          items={sorts}
          value={sort}
          onValueChange={(value) => {
            if (isSort(value)) {
              onSort(value);
            }
          }}
        >
          <SelectTrigger size="sm" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sorts.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

export function BulkBar({
  shown,
  selected,
  canClose,
  canReopen,
  selectAllRef,
  onSelectAll,
  onAction,
}: {
  shown: number;
  selected: number;
  canClose: boolean;
  canReopen: boolean;
  selectAllRef: Ref<HTMLButtonElement>;
  onSelectAll: (selected: boolean) => void;
  onAction: (action: Action) => void;
}) {
  const all = shown > 0 && selected === shown;
  return (
    <div
      data-zone="toolbar"
      className="border-border-muted flex flex-wrap items-center gap-2 border-b pb-3"
    >
      <Field orientation="horizontal" className="me-auto w-auto">
        <Checkbox
          ref={selectAllRef}
          checked={all || (selected > 0 ? "indeterminate" : false)}
          disabled={shown === 0}
          onCheckedChange={(checked) => onSelectAll(checked === true)}
        />
        <FieldLabel>Select all shown</FieldLabel>
      </Field>
      <span className="text-muted-foreground text-sm tabular-nums">
        {selected} selected
      </span>
      <Button
        size="sm"
        variant="secondary"
        disabled={!canClose}
        onClick={() => onAction("close")}
      >
        Close
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={!canReopen}
        onClick={() => onAction("reopen")}
      >
        Reopen
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={selected === 0}
        onClick={() => onAction("archive")}
      >
        Archive
      </Button>
    </div>
  );
}

export function FailureAlert({
  action,
  holders,
  retryable,
  onRetry,
}: {
  action: Action;
  holders: readonly string[];
  /** How many of the failed permits Retry acts on. */
  retryable: number;
  onRetry: () => void;
}) {
  const skipped = holders.length - retryable;
  return (
    <Alert tone="warning" data-zone="toolbar">
      <DangerTriangleIcon />
      <AlertTitle>
        {verbs[action].label} failed for {permitCount(holders.length)}
      </AlertTitle>
      <AlertDescription>
        {holders.join(", ")} {holders.length === 1 ? "is" : "are"} unchanged.
        {skipped && retryable
          ? ` Retry leaves out ${permitCount(skipped)} hidden by the filters.`
          : null}
        {skipped && !retryable
          ? " The filters hide them; clear the filters to retry."
          : null}
      </AlertDescription>
      {retryable ? (
        <AlertAction>
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}
