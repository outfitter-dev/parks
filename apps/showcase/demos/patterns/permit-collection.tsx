"use client";

import { Button } from "@outfitter/parks/components/button";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
import { ItemGroup } from "@outfitter/parks/components/item";
import { Spinner } from "@outfitter/parks/components/spinner";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent, RefObject } from "react";

import { BulkBar, FailureAlert, FilterBar } from "./permit-controls";
import {
  CollectionEmpty,
  DetailPlaceholder,
  GoneNotice,
  PermitDetail,
  PermitRow,
} from "./permit-parts";
import {
  actionLatency,
  failingPark,
  initialPermits,
  notesFor,
  notesLatency,
} from "./permit-service";
import {
  eligible,
  findPermit,
  holderOf,
  initialCollection,
  nearest,
  permitCount,
  reconcile,
  retryable,
  settle,
  verbs,
  visiblePermits,
} from "./permit-state";
import type { Action, CollectionState } from "./permit-state";

type Zone = "row-select" | "row-inspect" | "detail" | "toolbar";

function isZone(value: string | undefined): value is Zone {
  return (
    value === "row-select" ||
    value === "row-inspect" ||
    value === "detail" ||
    value === "toolbar"
  );
}

type FocusRequest =
  | { kind: "detail"; force?: boolean }
  | { kind: "row"; id: string }
  | null;

type Targets = {
  search: RefObject<HTMLInputElement | null>;
  selectAll: RefObject<HTMLButtonElement | null>;
  emptyAction: RefObject<HTMLButtonElement | null>;
  listPane: RefObject<HTMLDivElement | null>;
  detailTitle: RefObject<HTMLHeadingElement | null>;
  rows: RefObject<Map<string, HTMLButtonElement>>;
  checkboxes: RefObject<Map<string, HTMLButtonElement>>;
};

function isHidden(element: HTMLElement | null) {
  return !element || getComputedStyle(element).display === "none";
}

function enabled(element: HTMLElement | null) {
  return element && !element.matches(":disabled") ? element : undefined;
}

type Focused = { element: HTMLElement; zone: Zone; id?: string };

/** Moves focus that its control lost to the nearest stable place. */
function rescue(
  focused: Focused | undefined,
  previous: readonly string[],
  current: readonly string[],
  targets: Targets
) {
  if (!focused) {
    return;
  }
  const { element, zone, id } = focused;
  const lost = !element.isConnected || element.matches(":disabled");
  const active = document.activeElement;
  if (!lost || (active && active !== document.body && active !== element)) {
    return;
  }
  const anchor =
    zone === "toolbar" || !id ? undefined : nearest(id, previous, current);
  const rows = zone === "row-select" ? targets.checkboxes : targets.rows;
  // While the detail replaces the list, the list's controls can't take focus.
  const target = isHidden(targets.listPane.current)
    ? targets.detailTitle.current
    : ((anchor ? rows.current.get(anchor) : undefined) ??
      enabled(targets.selectAll.current) ??
      targets.emptyAction.current ??
      targets.search.current);
  target?.focus();
}

/**
 * Keeps keyboard focus on a stable permit while the list changes under it.
 * Focus only moves when the focused control disappeared or disabled, or when
 * the person opened or left a permit.
 */
function useFocusKeeper(visibleIds: readonly string[], targets: Targets) {
  const last = useRef<Focused>(undefined);
  const previousOrder = useRef<readonly string[]>([]);
  const request = useRef<FocusRequest>(null);

  useLayoutEffect(() => {
    const previous = previousOrder.current;
    previousOrder.current = visibleIds;
    const pending = request.current;
    request.current = null;
    const title = targets.detailTitle.current;
    // Opening a permit moves focus only when the detail replaces the list.
    if (
      pending?.kind === "detail" &&
      title &&
      (pending.force || isHidden(targets.listPane.current))
    ) {
      title.focus();
      return;
    }
    if (pending?.kind === "row") {
      targets.rows.current.get(pending.id)?.focus();
      return;
    }
    rescue(last.current, previous, visibleIds, targets);
  });

  function track(event: FocusEvent<HTMLElement>) {
    const owner = event.target.closest<HTMLElement>("[data-zone]");
    const zone = owner?.dataset.zone;
    last.current = isZone(zone)
      ? { element: event.target, zone, id: owner?.dataset.record }
      : undefined;
  }

  return { track, request };
}

function refInto(map: RefObject<Map<string, HTMLButtonElement>>, id: string) {
  return (element: HTMLButtonElement | null) => {
    if (element) {
      map.current.set(id, element);
    } else {
      map.current.delete(id);
    }
  };
}

export function PermitCollection() {
  const [state, setState] = useState(() => initialCollection(initialPermits));
  const [failNext, setFailNext] = useState(false);
  const [pending, setPending] = useState(false);
  const [notes, setNotes] = useState<{ id: string; text: string | null }>();

  const timers = useRef(new Set<number>());
  const busy = useRef(false);
  const notesRequest = useRef(0);
  const targets: Targets = {
    search: useRef<HTMLInputElement>(null),
    selectAll: useRef<HTMLButtonElement>(null),
    emptyAction: useRef<HTMLButtonElement>(null),
    listPane: useRef<HTMLDivElement>(null),
    detailTitle: useRef<HTMLHeadingElement>(null),
    rows: useRef(new Map<string, HTMLButtonElement>()),
    checkboxes: useRef(new Map<string, HTMLButtonElement>()),
  };

  const visible = visiblePermits(state);
  const focus = useFocusKeeper(
    visible.map((permit) => permit.id),
    targets
  );
  const live = state.permits.filter((permit) => !permit.archived);
  const archivedCount = state.permits.length - live.length;
  const selected = visible.filter((permit) => state.selected.has(permit.id));
  const inspected = state.inspected
    ? findPermit(state, state.inspected)
    : undefined;
  const retryIds = retryable(state);

  useEffect(() => {
    const scheduled = timers.current;
    return () => {
      for (const id of scheduled) {
        window.clearTimeout(id);
      }
    };
  }, []);

  function schedule(delay: number, task: () => void) {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      task();
    }, delay);
    timers.current.add(id);
  }

  function update(
    change: (current: CollectionState) => CollectionState,
    message = ""
  ) {
    setState((current) => reconcile(change(current), message));
  }

  function inspect(id: string, force = false) {
    const permit = findPermit(state, id);
    if (!permit) {
      return;
    }
    const token = notesRequest.current + 1;
    notesRequest.current = token;
    setNotes({ id, text: null });
    // Only the latest request may fill the pane: a slow answer for a permit
    // someone has left is dropped.
    schedule(notesLatency(permit), () => {
      if (token === notesRequest.current) {
        setNotes({ id, text: notesFor(id) });
      }
    });
    focus.request.current = { kind: "detail", force };
    update((current) => ({ ...current, inspected: id, gone: null }));
  }

  function back() {
    if (state.inspected) {
      focus.request.current = { kind: "row", id: state.inspected };
    }
    update((current) => ({ ...current, inspected: null }));
  }

  function run(action: Action, ids: readonly string[]) {
    if (busy.current || ids.length === 0) {
      return;
    }
    const failing = new Set(
      failNext
        ? ids.filter((id) => findPermit(state, id)?.park === failingPark)
        : []
    );
    busy.current = true;
    setFailNext(false);
    setPending(true);
    setState((current) => ({
      ...current,
      failure: null,
      message: `${verbs[action].doing} ${permitCount(ids.length)}…`,
    }));
    schedule(actionLatency, () => {
      busy.current = false;
      setPending(false);
      const done = ids.filter((id) => !failing.has(id));
      const failed = ids.filter((id) => failing.has(id));
      // Results apply by permit, whatever is on screen now.
      setState((current) => settle(current, action, done, failed));
    });
  }

  function retry() {
    if (state.failure) {
      run(state.failure.action, retryIds);
    }
  }

  function clearFilters() {
    update(
      (current) => ({ ...current, query: "", filter: "All" }),
      "Filters cleared."
    );
    targets.search.current?.focus();
  }

  function restoreArchived() {
    update(
      (current) => ({
        ...current,
        permits: current.permits.map((permit) => ({
          ...permit,
          archived: false,
        })),
      }),
      `Restored ${permitCount(archivedCount)}.`
    );
    targets.search.current?.focus();
  }

  function showGone() {
    const { gone } = state;
    if (!gone) {
      return;
    }
    update((current) =>
      gone.reason === "archived"
        ? {
            ...current,
            permits: current.permits.map((permit) =>
              permit.id === gone.id ? { ...permit, archived: false } : permit
            ),
          }
        : { ...current, query: "", filter: "All" }
    );
    // The button that asked for this disappears, so land on the permit.
    inspect(gone.id, true);
  }

  function reset() {
    for (const id of timers.current) {
      window.clearTimeout(id);
    }
    timers.current.clear();
    busy.current = false;
    notesRequest.current += 1;
    setPending(false);
    setNotes(undefined);
    setFailNext(false);
    setState({
      ...initialCollection(initialPermits),
      message: "Example reset.",
    });
    targets.search.current?.focus();
  }

  return (
    <div
      className="@container flex w-full min-w-0 flex-col gap-4"
      onFocus={focus.track}
    >
      {/* Action feedback sits outside both panes, so it stays visible when
          the detail replaces the list on a narrow screen. */}
      <div className="flex flex-col gap-3">
        <p role="status" className="flex min-h-5 items-center gap-2 text-sm">
          {pending ? <Spinner /> : null}
          {state.message}
        </p>
        {state.failure ? (
          <FailureAlert
            action={state.failure.action}
            holders={state.failure.ids.map((id) => holderOf(state, id))}
            retryable={retryIds.length}
            onRetry={retry}
          />
        ) : null}
      </div>
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_--spacing(72)]">
        <div
          ref={targets.listPane}
          className={
            inspected
              ? "hidden min-w-0 flex-col gap-3 @3xl:flex"
              : "flex min-w-0 flex-col gap-3"
          }
        >
          {/* Narrow screens hide the detail pane, so the list says why the
              open permit closed. Only one copy is displayed at a time. */}
          {state.gone ? (
            <div className="@3xl:hidden">
              <GoneNotice
                gone={state.gone}
                holder={holderOf(state, state.gone.id)}
                onShow={showGone}
              />
            </div>
          ) : null}
          <FilterBar
            query={state.query}
            filter={state.filter}
            sort={state.sort}
            searchRef={targets.search}
            onQuery={(query) => update((current) => ({ ...current, query }))}
            onFilter={(filter) => update((current) => ({ ...current, filter }))}
            onSort={(sort) => update((current) => ({ ...current, sort }))}
          />
          <p role="status" className="text-muted-foreground text-sm">
            Showing {visible.length} of {permitCount(live.length)}
            {archivedCount ? ` · ${archivedCount} archived` : ""}
          </p>
          <BulkBar
            shown={visible.length}
            selected={selected.length}
            canClose={eligible(selected, "close").length > 0}
            canReopen={eligible(selected, "reopen").length > 0}
            selectAllRef={targets.selectAll}
            onSelectAll={(all) =>
              update((current) => ({
                ...current,
                selected: new Set(
                  all ? visible.map((permit) => permit.id) : []
                ),
              }))
            }
            onAction={(action) => run(action, eligible(selected, action))}
          />
          {visible.length ? (
            <ItemGroup variant="list" render={<ul aria-label="Permits" />}>
              {visible.map((permit) => (
                <PermitRow
                  key={permit.id}
                  permit={permit}
                  selected={state.selected.has(permit.id)}
                  inspected={permit.id === state.inspected}
                  selectRef={refInto(targets.checkboxes, permit.id)}
                  inspectRef={refInto(targets.rows, permit.id)}
                  onInspect={() => inspect(permit.id)}
                  onSelect={(checked) =>
                    update((current) => {
                      const next = new Set(current.selected);
                      if (checked) {
                        next.add(permit.id);
                      } else {
                        next.delete(permit.id);
                      }
                      return { ...current, selected: next };
                    })
                  }
                />
              ))}
            </ItemGroup>
          ) : (
            <CollectionEmpty
              archivedOnly={live.length === 0}
              filtered={state.query.trim() !== "" || state.filter !== "All"}
              actionRef={targets.emptyAction}
              onRestore={restoreArchived}
              onClear={clearFilters}
            />
          )}
        </div>
        <section
          aria-label="Permit details"
          data-zone="detail"
          data-record={inspected?.id}
          className={
            inspected
              ? "flex min-w-0 flex-col gap-4"
              : "hidden min-w-0 flex-col gap-4 @3xl:flex"
          }
        >
          {inspected ? (
            <PermitDetail
              permit={inspected}
              notes={notes?.id === inspected.id ? notes.text : null}
              titleRef={targets.detailTitle}
              onBack={back}
              onAction={(action) => run(action, [inspected.id])}
            />
          ) : (
            <DetailPlaceholder
              gone={state.gone}
              holder={state.gone ? holderOf(state, state.gone.id) : ""}
              onShow={showGone}
            />
          )}
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <Field orientation="horizontal" className="w-auto">
          <Checkbox
            checked={failNext}
            onCheckedChange={(checked) => setFailNext(checked === true)}
          />
          <FieldLabel>
            Fail {failingPark} permits on the next action (demo only)
          </FieldLabel>
        </Field>
        <Button type="button" variant="secondary" size="sm" onClick={reset}>
          Reset
        </Button>
      </div>
    </div>
  );
}
