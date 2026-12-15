"use client";

import { Button } from "@outfitter/parks/components/button";
import { GroupLabel } from "@outfitter/parks/components/group-label";
import { Input } from "@outfitter/parks/components/input";
import { NavItem } from "@outfitter/parks/components/nav-item";
import { HamburgerMenuIcon } from "@solar-icons/react/linear/hamburger-menu";
import { Widget2Icon } from "@solar-icons/react/linear/widget-2";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useRef, useState } from "react";

import { entries, sections } from "#lib/nav";

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLButtonElement>(null);
  // On narrow screens the nav folds behind a menu button, so a page's
  // content shows on the first screen. Any navigation closes it, Back
  // included.
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  const matches = entries.filter((entry) => {
    const text =
      `${entry.title} ${entry.summary} ${entry.section}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const [open, setOpen] = useState(false);
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setOpen(false);
    setQuery("");
  }
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] md:grid-cols-[--spacing(60)_minmax(0,1fr)]">
      <aside
        className="bg-fill-subtle border-b md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-r md:border-b-0"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented) {
            return;
          }
          if (event.target !== menuRef.current && query) {
            setQuery("");
            event.preventDefault();
          } else if (open && menuRef.current?.getClientRects().length) {
            setOpen(false);
            menuRef.current.focus();
            event.preventDefault();
          }
        }}
      >
        <div className="flex items-center justify-between pe-2">
          <Link
            href="/"
            className="flex items-center gap-2 px-4 pt-4 pb-3 font-medium"
          >
            <Widget2Icon className="text-brand size-4" />
            Parks showcase
          </Link>
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            ref={menuRef}
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="showcase-nav"
            onClick={() => setOpen(!open)}
          >
            <HamburgerMenuIcon />
          </Button>
        </div>
        <nav
          id="showcase-nav"
          aria-label="Workbench"
          className={`${open ? "flex" : "hidden"} flex-wrap gap-6 px-2 pb-4 md:flex md:flex-col md:flex-nowrap md:gap-4`}
        >
          <div className="w-full">
            <label htmlFor="showcase-filter" className="sr-only">
              Find a page
            </label>
            <Input
              id="showcase-filter"
              type="search"
              placeholder="Find a page…"
              value={query}
              onValueChange={setQuery}
              aria-describedby="showcase-results"
            />
            <p
              id="showcase-results"
              role="status"
              className="text-muted-foreground px-2 pt-2 text-sm"
            >
              {words.length
                ? `${matches.length} ${matches.length === 1 ? "page" : "pages"} found`
                : "Search names and descriptions"}
            </p>
          </div>
          {sections
            .filter((section) =>
              matches.some((entry) => entry.section === section.id)
            )
            .map((section) => (
              <div key={section.id} className="min-w-max">
                <GroupLabel className="px-2 pb-1">{section.title}</GroupLabel>
                <ul>
                  {matches
                    .filter((entry) => entry.section === section.id)
                    .map((entry) => {
                      const href = `/${entry.section}/${entry.slug}`;
                      const active = pathname === href;
                      return (
                        <li key={href}>
                          <NavItem
                            render={
                              <Link
                                href={href}
                                onNavigate={() => {
                                  setOpen(false);
                                  setQuery("");
                                }}
                              />
                            }
                            current={active}
                            size="sm"
                            className="text-sm"
                          >
                            {entry.title}
                          </NavItem>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
        </nav>
      </aside>
      <main className="min-w-0 px-4 pt-6 pb-20 md:px-8 md:py-6">
        {children}
      </main>
    </div>
  );
}
