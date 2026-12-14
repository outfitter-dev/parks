"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@outfitter/parks/components/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemMeta,
  ItemTarget,
  ItemTitle,
} from "@outfitter/parks/components/item";
import {
  SectionHeader,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from "@outfitter/parks/components/section-header";
import { Spinner } from "@outfitter/parks/components/spinner";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import type { Ref } from "react";

import { formatStart } from "./permit-service";
import type { Permit } from "./permit-service";
import type { Action, Gone } from "./permit-state";

export function PermitRow({
  permit,
  selected,
  inspected,
  onSelect,
  onInspect,
  selectRef,
  inspectRef,
}: {
  permit: Permit;
  selected: boolean;
  inspected: boolean;
  onSelect: (selected: boolean) => void;
  onInspect: () => void;
  selectRef: Ref<HTMLButtonElement>;
  inspectRef: Ref<HTMLButtonElement>;
}) {
  return (
    <Item size="sm" selected={inspected} render={<li />}>
      <ItemMedia data-zone="row-select" data-record={permit.id}>
        <Checkbox
          ref={selectRef}
          aria-label={`Select ${permit.holder}`}
          checked={selected}
          onCheckedChange={(checked) => onSelect(checked === true)}
        />
      </ItemMedia>
      <ItemContent>
        <ItemTitle data-zone="row-inspect" data-record={permit.id}>
          <ItemTarget
            ref={inspectRef}
            aria-current={inspected ? "true" : undefined}
            onClick={onInspect}
          >
            {permit.holder}
          </ItemTarget>
        </ItemTitle>
        <ItemDescription>
          {permit.trail} · {permit.park}
        </ItemDescription>
      </ItemContent>
      <ItemMeta>{formatStart(permit.start)}</ItemMeta>
      {permit.status === "Closed" ? (
        <ItemActions>
          <Badge variant="tint">Closed</Badge>
        </ItemActions>
      ) : null}
    </Item>
  );
}

export function PermitDetail({
  permit,
  notes,
  titleRef,
  onBack,
  onAction,
}: {
  permit: Permit;
  /** The loaded notes, or null while they load. */
  notes: string | null;
  titleRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onAction: (action: Action) => void;
}) {
  const open = permit.status === "Open";
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="self-start @3xl:hidden"
        onClick={onBack}
      >
        <AltArrowLeftIcon data-icon="inline-start" />
        All permits
      </Button>
      <SectionHeader>
        <SectionHeaderTitle
          ref={titleRef}
          tabIndex={-1}
          render={<h3 />}
          className="outline-none"
        >
          {permit.holder}
          {open ? null : <Badge variant="tint">Closed</Badge>}
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          {permit.trail} · {permit.park}
        </SectionHeaderDescription>
      </SectionHeader>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">Permit</dt>
          <dd className="tabular-nums">{permit.id}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Starts</dt>
          <dd>{formatStart(permit.start)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Nights</dt>
          <dd className="tabular-nums">{permit.nights}</dd>
        </div>
      </dl>
      <div className="flex flex-col gap-1 text-sm">
        <p className="font-medium">Ranger notes</p>
        {notes === null ? (
          <p className="text-muted-foreground flex items-center gap-2">
            <Spinner />
            Loading ranger notes…
          </p>
        ) : (
          <p data-notes={permit.id}>{notes}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onAction(open ? "close" : "reopen")}
        >
          {open ? "Close permit" : "Reopen permit"}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onAction("archive")}
        >
          Archive permit
        </Button>
      </div>
    </>
  );
}

/** Says why the open permit closed, with a button to bring it back. */
export function GoneNotice({
  gone,
  holder,
  onShow,
}: {
  gone: Gone;
  holder: string;
  onShow: () => void;
}) {
  const archived = gone.reason === "archived";
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle render={<h3 />}>{holder}&rsquo;s permit closed</EmptyTitle>
        <EmptyDescription>
          {archived
            ? "It was archived while you were viewing it."
            : "The current filters hide it."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="secondary" onClick={onShow}>
          {archived ? `Restore ${holder}'s permit` : `Show ${holder}'s permit`}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

/** The wide detail pane when no permit is open, saying why one closed. */
export function DetailPlaceholder({
  gone,
  holder,
  onShow,
}: {
  gone: Gone | null;
  holder: string;
  onShow: () => void;
}) {
  if (gone) {
    return <GoneNotice gone={gone} holder={holder} onShow={onShow} />;
  }
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle render={<h3 />}>No permit open</EmptyTitle>
        <EmptyDescription>
          Choose a holder to see the permit&rsquo;s details.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/** No permits at all, or none that match: each with its own recovery. */
export function CollectionEmpty({
  archivedOnly,
  filtered,
  actionRef,
  onRestore,
  onClear,
}: {
  archivedOnly: boolean;
  filtered: boolean;
  actionRef: Ref<HTMLButtonElement>;
  onRestore: () => void;
  onClear: () => void;
}) {
  if (archivedOnly) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle render={<h3 />}>No permits</EmptyTitle>
          <EmptyDescription>
            Every permit is archived. Archived permits can be restored.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button ref={actionRef} variant="secondary" onClick={onRestore}>
            Restore archived permits
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle render={<h3 />}>No permits match</EmptyTitle>
        <EmptyDescription>
          {filtered
            ? "No permit matches the search and status filters."
            : "No permits to show."}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button ref={actionRef} variant="secondary" onClick={onClear}>
            Clear filters
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}
