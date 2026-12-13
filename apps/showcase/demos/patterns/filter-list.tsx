"use client";

import { Button } from "@outfitter/parks/components/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@outfitter/parks/components/empty";
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemMeta,
  ItemTitle,
} from "@outfitter/parks/components/item";
import { Prose } from "@outfitter/parks/components/prose";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import Link from "next/link";
import { useRef, useState } from "react";

import { Specimen } from "../kit";

const trails = [
  { name: "Ocean Path", status: "Open" },
  { name: "Beehive Trail", status: "Closed" },
  { name: "Jordan Pond Path", status: "Open" },
];

function TrailList() {
  const [filter, setFilter] = useState("All");
  const all = useRef<HTMLButtonElement>(null);
  const results = trails.filter(
    (trail) => filter === "All" || trail.status === filter
  );
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <ToggleGroup
        aria-label="Trail status"
        size="sm"
        deselectable={false}
        value={[filter]}
        onValueChange={([next]) => {
          if (next) {
            setFilter(next);
          }
        }}
      >
        <ToggleGroupItem ref={all} value="All">
          All
        </ToggleGroupItem>
        {["Open", "Closed", "Planned"].map((status) => (
          <ToggleGroupItem key={status} value={status}>
            {status}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p role="status" className="text-muted-foreground text-sm">
        Showing {results.length} of {trails.length} trails
      </p>
      {results.length ? (
        <ItemGroup
          role="list"
          render={<ul aria-label="Trails" />}
          variant="list"
        >
          {results.map((trail) => (
            <Item key={trail.name} render={<li />} size="sm">
              <ItemContent>
                <ItemTitle>{trail.name}</ItemTitle>
              </ItemContent>
              <ItemMeta>{trail.status}</ItemMeta>
            </Item>
          ))}
        </ItemGroup>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle render={<h3 />}>
              {filter === "All"
                ? "No trails"
                : `No ${filter.toLowerCase()} trails`}
            </EmptyTitle>
          </EmptyHeader>
          {filter === "All" ? null : (
            <EmptyContent>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setFilter("All");
                  all.current?.focus();
                }}
              >
                Show all
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}
    </div>
  );
}

export function FilterListPattern() {
  return (
    <div className="max-w-2xl">
      <Specimen
        title="Filter trails"
        note="Choose Planned to try an empty result. Trail statuses are examples."
      >
        <TrailList />
      </Specimen>
      <Prose>
        <h2>When to use a filter</h2>
        <p>
          Use a ToggleGroup for a few visible choices that narrow one list. Use
          Select for a longer list of choices, Combobox when people need to
          search them, and Tabs for separate panels.
        </p>
        <h2>What changes</h2>
        <p>
          Choosing a status changes which trails appear immediately. The records
          stay intact. Keep the active filter visible even when nothing matches.
          If a request fails, keep the filter and offer a retry so people can
          tell the difference between an error and an empty result.
        </p>
        <h2>Who owns the change</h2>
        <p>
          ToggleGroup handles focus and selection. The app applies the query,
          returns to the first page when the filter changes and decides whether
          to store the filter in the URL for sharing.
        </p>
        <h2>Check the result</h2>
        <ol>
          <li>
            Choose Planned. Check that it stays pressed with zero matches.
          </li>
          <li>
            Choose Show all. All three trails should return with focus on All.
          </li>
          <li>
            Press the right arrow to focus Open. The list should stay put until
            you press Space, then show two trails.
          </li>
        </ol>
        <h2>Related examples</h2>
        <p>
          Compare the controls in{" "}
          <Link href="/components/tabs">Tabs and toggles</Link> or filter
          questions in <Link href="/compositions/needs-you">Needs you</Link>.
        </p>
      </Prose>
    </div>
  );
}
