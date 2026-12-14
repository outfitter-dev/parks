/*
 * State for the Manage a collection pattern. The list owns the query, status
 * filter, sort and selection; the detail pane owns which permit is open. The
 * permits stand in for the app's records, changed only by confirmed results.
 */
import type { Permit } from "./permit-service";

export const filters = ["All", "Open", "Closed"] as const;
export type Filter = (typeof filters)[number];

export type SortKey = "start" | "holder" | "park";

export const sorts: { value: SortKey; label: string }[] = [
  { value: "start", label: "Start date" },
  { value: "holder", label: "Holder" },
  { value: "park", label: "Park" },
];

export function isFilter(value: unknown): value is Filter {
  return filters.some((filter) => filter === value);
}

export function isSort(value: unknown): value is SortKey {
  return sorts.some((sort) => sort.value === value);
}

export type Action = "close" | "reopen" | "archive";

export const verbs: Record<
  Action,
  { label: string; doing: string; done: string }
> = {
  close: { label: "Close", doing: "Closing", done: "Closed" },
  reopen: { label: "Reopen", doing: "Reopening", done: "Reopened" },
  archive: { label: "Archive", doing: "Archiving", done: "Archived" },
};

export function permitCount(count: number) {
  return `${count} ${count === 1 ? "permit" : "permits"}`;
}

/** Why the open permit left the view. */
export type Gone = { id: string; reason: "hidden" | "archived" };

export type CollectionState = {
  permits: readonly Permit[];
  query: string;
  filter: Filter;
  sort: SortKey;
  selected: ReadonlySet<string>;
  inspected: string | null;
  gone: Gone | null;
  message: string;
  failure: { action: Action; ids: readonly string[] } | null;
};

export function initialCollection(permits: readonly Permit[]): CollectionState {
  return {
    permits,
    query: "",
    filter: "All",
    sort: "start",
    selected: new Set(),
    inspected: null,
    gone: null,
    message: "",
    failure: null,
  };
}

function matches(permit: Permit, query: string, filter: Filter) {
  const needle = query.trim().toLowerCase();
  return (
    !permit.archived &&
    (filter === "All" || permit.status === filter) &&
    (needle === "" ||
      [permit.holder, permit.trail, permit.park].some((text) =>
        text.toLowerCase().includes(needle)
      ))
  );
}

export function visiblePermits(state: CollectionState): Permit[] {
  const { sort } = state;
  const shown = state.permits.filter((permit) =>
    matches(permit, state.query, state.filter)
  );
  // filter() made a new array, so sorting it in place leaves state untouched;
  // the showcase targets ES2022, which has no toSorted().
  // oxlint-disable-next-line unicorn/no-array-sort
  return shown.sort((a, b) => a[sort].localeCompare(b[sort]));
}

export function findPermit(state: CollectionState, id: string) {
  return state.permits.find((permit) => permit.id === id);
}

export function holderOf(state: CollectionState, id: string) {
  return findPermit(state, id)?.holder ?? id;
}

function goneMessage(state: CollectionState, gone: Gone) {
  const holder = holderOf(state, gone.id);
  return gone.reason === "archived"
    ? `${holder}'s permit was archived and its details closed.`
    : `${holder}'s permit is hidden by the filters, so its details closed.`;
}

/**
 * Selection and inspection follow what is visible: a selected permit that a
 * filter hides is deselected, and an open one closes the detail pane. Both
 * are added to the announcement.
 */
export function reconcile(
  next: CollectionState,
  message: string
): CollectionState {
  const visible = new Set(visiblePermits(next).map((permit) => permit.id));
  const notes = [message];
  // Archived permits leave the selection quietly: the action said so.
  const hidden = [...next.selected].filter(
    (id) => !visible.has(id) && !findPermit(next, id)?.archived
  );
  if (hidden.length) {
    notes.push(
      `${permitCount(hidden.length)} hidden by the filters ${hidden.length === 1 ? "was" : "were"} deselected.`
    );
  }
  let { gone, inspected } = next;
  // A permit that came back into view no longer needs its notice.
  if (gone && visible.has(gone.id)) {
    gone = null;
  }
  if (inspected && !visible.has(inspected)) {
    gone = {
      id: inspected,
      reason: findPermit(next, inspected)?.archived ? "archived" : "hidden",
    };
    notes.push(goneMessage(next, gone));
    inspected = null;
  }
  return {
    ...next,
    selected: new Set([...next.selected].filter((id) => visible.has(id))),
    inspected,
    gone,
    message: notes.filter(Boolean).join(" "),
  };
}

export function applyAction(permit: Permit, action: Action): Permit {
  if (action === "archive") {
    return { ...permit, archived: true };
  }
  return { ...permit, status: action === "close" ? "Closed" : "Open" };
}

/** Records the result of an action: succeeded permits change and leave the selection. */
export function settle(
  state: CollectionState,
  action: Action,
  done: readonly string[],
  failed: readonly string[]
): CollectionState {
  const total = done.length + failed.length;
  const one = failed.length === 1;
  // A permit acted on from the detail pane was never selected.
  const outcome = failed.every((id) => state.selected.has(id))
    ? `${one ? "stays" : "stay"} selected`
    : `${one ? "is" : "are"} unchanged`;
  const summary = failed.length
    ? `${verbs[action].done} ${done.length} of ${permitCount(total)}. ${failed.length} failed and ${outcome}.`
    : `${verbs[action].done} ${permitCount(done.length)}.`;
  return reconcile(
    {
      ...state,
      permits: state.permits.map((permit) =>
        done.includes(permit.id) ? applyAction(permit, action) : permit
      ),
      selected: new Set([...state.selected].filter((id) => !done.includes(id))),
      failure: failed.length ? { action, ids: failed } : null,
    },
    summary
  );
}

/** The permits a bulk action applies to among the selected ones. */
export function eligible(selected: readonly Permit[], action: Action) {
  return selected
    .filter((permit) => {
      if (action === "archive") {
        return true;
      }
      return permit.status === (action === "close" ? "Open" : "Closed");
    })
    .map((permit) => permit.id);
}

/**
 * The failed permits Retry acts on: those still shown that the action still
 * applies to. A failed permit a filter hides is left out, like the selection.
 */
export function retryable(state: CollectionState): string[] {
  const { failure } = state;
  if (!failure) {
    return [];
  }
  const shown = visiblePermits(state).filter((permit) =>
    failure.ids.includes(permit.id)
  );
  return eligible(shown, failure.action);
}

/**
 * The permit nearest to `anchor` in the old order that is still visible:
 * the anchor itself, then the next one, then the previous one.
 */
export function nearest(
  anchor: string,
  previous: readonly string[],
  current: readonly string[]
): string | undefined {
  if (current.includes(anchor)) {
    return anchor;
  }
  const index = previous.indexOf(anchor);
  if (index === -1) {
    return current[0];
  }
  const after = previous.slice(index + 1).find((id) => current.includes(id));
  if (after) {
    return after;
  }
  for (let position = index - 1; position >= 0; position -= 1) {
    const id = previous[position];
    if (id && current.includes(id)) {
      return id;
    }
  }
  return undefined;
}
