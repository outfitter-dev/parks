"use client";

import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from "@outfitter/parks/components/accordion";
import { Button } from "@outfitter/parks/components/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "@outfitter/parks/components/button-group";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@outfitter/parks/components/collapsible";
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemMeta,
  ItemTitle,
} from "@outfitter/parks/components/item";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@outfitter/parks/components/pagination";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { versions } from "#lib/fixtures";

import { Specimen } from "./kit";

export function DisclosureDemo() {
  return (
    <>
      <Specimen
        title="Collapsible"
        note="Opens one block in place: a sidebar group, older versions, a trace step."
        className="block"
      >
        <Collapsible className="max-w-md">
          <CollapsibleTrigger
            render={
              <Button variant="ghost" size="sm" className="group/trigger" />
            }
          >
            Older routing versions
            <AltArrowDownIcon
              data-icon="inline-end"
              className="transition-transform group-aria-expanded/trigger:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ItemGroup variant="list" className="mt-2">
              {versions.slice(1).map((version) => (
                <Item key={version.version} size="sm">
                  <ItemContent>
                    <ItemTitle>
                      v{version.version} · {version.change}
                    </ItemTitle>
                  </ItemContent>
                  <ItemMeta>{version.when}</ItemMeta>
                </Item>
              ))}
            </ItemGroup>
          </CollapsibleContent>
        </Collapsible>
      </Specimen>

      <Specimen
        title="Accordion"
        note="A stack of disclosure sections. These sections can open independently."
        className="block"
      >
        <Accordion className="max-w-md" defaultValue={["wake"]} multiple>
          <AccordionItem value="wake">
            <AccordionHeader>
              <AccordionTrigger>When does an agent wake?</AccordionTrigger>
            </AccordionHeader>
            <AccordionContent>
              <p>
                On every message in a channel it follows, or only when
                mentioned, depending on its wake setting.
              </p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="dry-run">
            <AccordionHeader>
              <AccordionTrigger>What does dry run do?</AccordionTrigger>
            </AccordionHeader>
            <AccordionContent>
              <p>
                Deliveries are recorded in the outbox but not sent, so you can
                check routing first.
              </p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="elevate">
            <AccordionHeader>
              <AccordionTrigger>Why does admin expire?</AccordionTrigger>
            </AccordionHeader>
            <AccordionContent>
              <p>
                Elevation lasts 15 minutes so a forgotten session can&rsquo;t
                change routing later.
              </p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Specimen>
    </>
  );
}

function AuditLogPagination() {
  const params = useSearchParams();
  const page = Number(params.get("page") ?? "1");

  return (
    <Pagination
      aria-label="Audit log pages"
      className="mx-0 max-w-full justify-start overflow-x-auto"
      page={page}
      pageCount={12}
      getHref={(target) => {
        const next = new URLSearchParams(params);
        next.set("page", String(target));
        return `?${next}#audit-log-pages`;
      }}
    >
      <PaginationContent>
        {({ items }) => (
          <>
            <PaginationItem>
              <PaginationPrevious />
            </PaginationItem>
            {items.map((item) => (
              <PaginationItem key={item}>
                {typeof item === "number" ? (
                  <PaginationLink page={item} aria-label={`Page ${item}`} />
                ) : (
                  <PaginationEllipsis />
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext />
            </PaginationItem>
          </>
        )}
      </PaginationContent>
    </Pagination>
  );
}

export function GroupsDemo() {
  return (
    <>
      <Specimen
        title="Button group"
        note="Joined buttons that act as one control: a split action, a pager, a zoom pair."
      >
        <ButtonGroup>
          <Button variant="secondary">Approve</Button>
          <ButtonGroupSeparator />
          <Button
            variant="secondary"
            size="icon"
            aria-label="More approval options"
          >
            <AltArrowDownIcon />
          </Button>
        </ButtonGroup>
        <ButtonGroup>
          <Button variant="outline">Day</Button>
          <Button variant="outline">Week</Button>
          <Button variant="outline">Month</Button>
        </ButtonGroup>
        <ButtonGroup>
          <ButtonGroupText>Timeout</ButtonGroupText>
          <Button variant="outline">30s</Button>
          <Button variant="outline">2m</Button>
        </ButtonGroup>
      </Specimen>

      <div id="audit-log-pages">
        <Specimen
          title="Pagination"
          note="These links keep the audit log page in the URL."
        >
          <Suspense fallback={null}>
            <AuditLogPagination />
          </Suspense>
        </Specimen>
      </div>
    </>
  );
}
