"use client";

import { Button } from "@outfitter/parks/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@outfitter/parks/components/dropdown-menu";
import { Mark } from "@outfitter/parks/components/mark";
import { NavItem } from "@outfitter/parks/components/nav-item";
import { cn } from "@outfitter/parks/lib/utils";
import { HamburgerMenuIcon } from "@solar-icons/react/linear/hamburger-menu";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { AppNavigation } from "./app-sidebar";

/** A page with top navigation. Search and account actions remain app-owned. */
export function TopBarFrame({
  navigation,
  place,
  search,
  actions,
  className,
  children,
}: {
  navigation: AppNavigation;
  place: string;
  /** A labelled search control or trigger. It remains visible at phone width. */
  search?: ReactNode;
  /** Account or other actions, typically an Avatar menu. */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const { name, mark, items, link: Anchor = "a" } = navigation;
  const [open, setOpen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const desktopNav = useRef<HTMLElement>(null);
  const triggerFocused = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const navigationFocused = useRef(false);
  const wasWide = useRef(false);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) {
      return;
    }
    const measure = () => {
      const wide = (desktopNav.current?.getClientRects().length ?? 0) > 0;
      if (wide && !wasWide.current) {
        const menuWasOpen = menu.current?.contains(document.activeElement);
        setOpen(false);
        if (menuWasOpen || triggerFocused.current) {
          requestAnimationFrame(() => firstLink.current?.focus());
        }
      }
      if (!wide && wasWide.current && navigationFocused.current) {
        trigger.current?.focus();
      }
      wasWide.current = wide;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (desktopNav.current) {
      observer.observe(desktopNav.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frame}
      className={cn(
        "bg-background text-foreground @container/topbar min-w-0",
        className
      )}
    >
      <header className="flex min-h-16 flex-wrap items-center gap-2 border-b px-4 py-2">
        <Mark tone="brand" variant="solid">
          {mark}
        </Mark>
        <span className="min-w-0 flex-1 truncate font-semibold @4xl/topbar:flex-none">
          {name}
        </span>
        <nav
          ref={desktopNav}
          aria-label="Main"
          onFocusCapture={() => {
            navigationFocused.current = true;
          }}
          onBlurCapture={(event) => {
            if (
              event.relatedTarget instanceof Node &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              navigationFocused.current = false;
            }
          }}
          className="hidden min-w-0 flex-1 items-center gap-1 @4xl/topbar:flex"
        >
          {items.map((item, index) => (
            <NavItem
              key={item.id}
              ref={index === 0 ? firstLink : undefined}
              current={place === item.id}
              render={<Anchor href={item.href ?? "#"} />}
              className="w-auto"
            >
              {item.label}
            </NavItem>
          ))}
        </nav>
        <div className="@4xl/topbar:hidden">
          <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger
              render={
                <Button
                  ref={trigger}
                  onFocus={() => {
                    triggerFocused.current = true;
                  }}
                  onBlur={(event) => {
                    if (event.relatedTarget !== null) {
                      triggerFocused.current = false;
                    }
                  }}
                  variant="ghost"
                  size="icon"
                  aria-label="Main navigation"
                />
              }
            >
              <HamburgerMenuIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent ref={menu} align="end">
              {items.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  render={
                    <Anchor
                      href={item.href ?? "#"}
                      aria-current={place === item.id ? "page" : undefined}
                    />
                  }
                >
                  <item.icon />
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {search ? <div className="min-w-0">{search}</div> : null}
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </header>
      {children}
    </div>
  );
}
