"use client";

/*
 * The Parks app shell, from the registry: AppFrame (sidebar and page),
 * PageBar (the bar at the top of a page or pane) and SidebarToggle. Wide
 * frames dock the sidebar; narrow ones open it over the page as a modal.
 */

import { Button } from "@outfitter/parks/components/button";
import { cn } from "@outfitter/parks/lib/utils";
import { PanelLeftCloseIcon } from "@solar-icons/react/linear/panel-left-close";
import { PanelLeftOpenIcon } from "@solar-icons/react/linear/panel-left-open";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";

import { SidebarPanel, SidebarRail } from "./app-sidebar";
import type { AppNavigation } from "./app-sidebar";

export type { AppNavigation } from "./app-sidebar";

/**
 * How the frame draws its sidebar and page.
 * - `inset` (web): the sidebar sits flush on a canvas and the page is a
 *   rounded, lifted container held `gutter` px off the window edges.
 * - `floating` (Apple): the sidebar floats inside the window over one
 *   continuous page.
 */
export type ShellStyle = "inset" | "floating";
export type Shell = { style: ShellStyle; gutter: number };
export const defaultShell: Shell = { style: "inset", gutter: 8 };

const focusable =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** Frame widths at or above this dock the sidebar; below it the sidebar opens over the page. Sits between the tablet (820px) and a laptop window with the workbench nav (~960px). */
const DOCK_MIN_WIDTH = 896;

/** Shared motion for the sidebar: where it sits and the space it takes. */
const sidebarMotion =
  "duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";

const SidebarContext = createContext<{
  expanded: boolean;
  docked: boolean;
  /** The collapsed sidebar left a rail, which carries the way back in. */
  rail: boolean;
  ready: boolean;
  toggleRef: RefObject<HTMLButtonElement | null>;
  toggle: () => void;
} | null>(null);

/**
 * The bar at the top of a page or pane: the sidebar toggle, a title, then
 * actions at the end. One height and padding for every pane.
 */
export function PageBar({
  title,
  start,
  as: Title = "h1",
  toggle = true,
  className,
  children,
}: {
  title?: ReactNode;
  /** In place of a title, such as a breadcrumb path. */
  start?: ReactNode;
  /** The title element. Panes inside a page use "h2" or "span". */
  as?: "h1" | "h2" | "span";
  toggle?: boolean;
  className?: string;
  /** Actions, placed at the end. */
  children?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "flex min-h-14 shrink-0 items-center gap-1.5 ps-3 pe-4",
        className
      )}
    >
      {toggle ? <SidebarToggle /> : null}
      {title == null ? null : (
        <Title className="min-w-0 truncate font-semibold">{title}</Title>
      )}
      {start == null ? null : <div className="min-w-0 flex-1">{start}</div>}
      {children ? (
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {children}
        </div>
      ) : null}
    </header>
  );
}

/**
 * Shows the sidebar from the page header, just before the title. While the
 * sidebar is docked it carries its own hide button, so this one folds away to
 * nothing; when the sidebar leaves, it grows back in and pushes the title over.
 * Header rows use `gap-1.5`, which the folded state cancels with its margins.
 */
export function SidebarToggle() {
  const sidebar = useContext(SidebarContext);
  if (!sidebar) {
    return null;
  }
  const folded = sidebar.docked || sidebar.rail;
  return (
    <div
      inert={folded}
      className={cn(
        "flex shrink-0 overflow-hidden transition-[width,margin,opacity] ease-out motion-reduce:transition-none",
        sidebar.ready ? "duration-300" : "duration-0",
        folded ? "ms-1 -me-1.5 w-0 opacity-0" : "w-7 opacity-100"
      )}
    >
      <Button
        ref={sidebar.toggleRef}
        variant="ghost"
        size="icon-sm"
        aria-label={sidebar.expanded ? "Hide sidebar" : "Show sidebar"}
        aria-expanded={sidebar.expanded}
        onClick={sidebar.toggle}
      >
        {sidebar.expanded ? <PanelLeftCloseIcon /> : <PanelLeftOpenIcon />}
      </Button>
    </div>
  );
}

/**
 * The app frame: the sidebar and the page. Wide frames dock the expanded
 * sidebar beside the page; narrow ones start collapsed and open it over the
 * page. The toggle sits before the title in each page header, so it never
 * moves and the headers need no room for a collapsed control.
 *
 * Two shell styles share everything inside the page (see `#lib/shell`):
 * - inset (web): the sidebar sits flush on the canvas and the page is a
 *   rounded, lifted container held `--g` off the window's top, right and
 *   bottom. At a gutter of 0 its right corners square off against the edge.
 * - floating (Apple): the sidebar floats inside the window with a gap on
 *   every side, the way macOS 26 draws it, over one continuous page.
 */
export function AppFrame({
  navigation,
  place,
  shell = defaultShell,
  title,
  actions,
  className,
  children,
}: {
  navigation: AppNavigation;
  place: string;
  shell?: Shell;
  /** Omit the title when the page supplies pane-level headers. */
  title?: ReactNode;
  actions?: ReactNode;
  /** For the frame itself, such as `min-h-svh` when it is the whole page. */
  className?: string;
  children: ReactNode;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [railAnchor, setRailAnchor] = useState<HTMLDivElement | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const focusToggleWhenNarrow = useRef(false);
  const inset = shell.style === "inset";
  const flush = shell.gutter === 0;
  const gutterStyle: CSSProperties & { "--shell-gutter": string } = {
    "--shell-gutter": `${shell.gutter}px`,
  };
  const [wide, setWide] = useState(true);
  const [expanded, setExpanded] = useState(true);
  // Transitions start after the first measurement, so a narrow frame doesn't animate closed on load.
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) {
      return;
    }
    let lastMeasuredWide = frame.offsetWidth >= DOCK_MIN_WIDTH;
    const measure = () => {
      const next = frame.offsetWidth >= DOCK_MIN_WIDTH;
      if (lastMeasuredWide !== next) {
        const active = frame.ownerDocument.activeElement;
        focusToggleWhenNarrow.current =
          lastMeasuredWide &&
          !next &&
          active instanceof HTMLElement &&
          asideRef.current?.contains(active) === true;
        setExpanded(next);
        lastMeasuredWide = next;
      }
      setWide(next);
    };
    measure();
    setExpanded(lastMeasuredWide);
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    const frameId = requestAnimationFrame(() => setReady(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameId);
    };
  }, []);

  useLayoutEffect(() => {
    if (!wide && !expanded && focusToggleWhenNarrow.current) {
      focusToggleWhenNarrow.current = false;
      toggleRef.current?.focus();
    }
  }, [expanded, wide]);

  const docked = wide && expanded;
  const overlay = !wide && expanded;
  // The web style leaves an icon rail where a collapsed sidebar was, on frames wide enough to dock it.
  const rail = inset && wide && !expanded;
  const motion = ready ? sidebarMotion : "transition-none";
  const hide = () => setExpanded(false);

  // Opened over the page, the sidebar is modal: focus moves into it and Tab
  // cycles inside it, the page and rail behind it are inert, Escape closes it
  // from anywhere, and focus returns to whatever opened it.
  const trapTab = (event: KeyboardEvent) => {
    const aside = asideRef.current;
    const items = Array.from(
      aside?.querySelectorAll<HTMLElement>(focusable) ?? []
    );
    const first = items[0];
    const last = items.at(-1);
    if (!aside || !first || !last) {
      return;
    }
    const current = document.activeElement;
    const edge = event.shiftKey ? first : last;
    if (current === edge || !aside.contains(current)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  };

  useEffect(() => {
    if (!overlay) {
      return;
    }
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement ? active : null;
    asideRef.current?.querySelector<HTMLElement>(focusable)?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
      } else if (event.key === "Tab") {
        trapTab(event);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const opener = openerRef.current;
      openerRef.current = null;
      const activeAtClose = document.activeElement;
      const restoreOpener =
        activeAtClose === null ||
        activeAtClose === document.body ||
        (activeAtClose instanceof Node &&
          frameRef.current?.contains(activeAtClose) === true);
      // Wait a frame and a task, so the page is no longer inert and the
      // browser has finished moving focus off the now-inert sidebar.
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (
            restoreOpener &&
            opener?.isConnected &&
            !opener.closest("[inert]")
          ) {
            opener.focus();
          }
        }, 0);
      });
    };
  }, [overlay]);

  const backdrop = overlay ? (
    <Button
      variant="backdrop"
      aria-label="Hide sidebar"
      onClick={hide}
      className="absolute inset-0 z-20"
    />
  ) : null;

  const header =
    title == null ? null : <PageBar title={title}>{actions}</PageBar>;

  return (
    <SidebarContext.Provider
      value={{
        expanded,
        docked,
        rail,
        ready,
        toggleRef,
        toggle: () => setExpanded(!expanded),
      }}
    >
      <div
        ref={frameRef}
        data-shell={shell.style}
        style={gutterStyle}
        className={cn(
          "text-foreground relative flex min-h-160 overflow-hidden",
          // --g is the container's gutter: the shell's value, or nothing on a phone.
          inset
            ? "bg-canvas [--g:var(--shell-gutter)] @max-md:[--g:--spacing(0)]"
            : "bg-background",
          className
        )}
      >
        {/* Holds the docked sidebar's width in the page flow, and gives it up as the sidebar shrinks. */}
        <div
          aria-hidden
          className={cn(
            "shrink-0 transition-[width]",
            motion,
            docked
              ? inset
                ? "w-56"
                : "w-[calc(--spacing(56)+--spacing(2))]"
              : rail
                ? "w-14"
                : "w-0"
          )}
        />
        {backdrop}
        {inset ? (
          <div
            ref={setRailAnchor}
            inert={!rail || overlay}
            className={cn(
              "absolute inset-y-0 start-0 z-10 flex w-14 flex-col items-center pt-[calc(var(--g)+--spacing(2.5))] pb-(--g) transition-opacity",
              motion,
              rail ? "opacity-100 delay-150" : "pointer-events-none opacity-0"
            )}
          >
            <SidebarRail
              navigation={navigation}
              place={place}
              gutter={shell.gutter}
              anchor={railAnchor}
              onDock={() => setExpanded(true)}
            />
          </div>
        ) : null}
        <aside
          ref={asideRef}
          aria-label="Sidebar"
          role={overlay ? "dialog" : undefined}
          aria-modal={overlay ? true : undefined}
          inert={!expanded}
          // Following a link from the sidebar over a narrow page closes it, even
          // when the app's link component keeps this frame mounted.
          onClick={(event) => {
            if (
              overlay &&
              event.target instanceof Element &&
              event.target.closest("a[href]")
            ) {
              hide();
            }
          }}
          className={cn(
            "absolute z-30 flex w-56 flex-col transition-[translate,opacity,box-shadow]",
            motion,
            expanded
              ? "translate-x-0 opacity-100"
              : "-translate-x-[calc(100%+--spacing(4))] opacity-0",
            inset
              ? // Flush on the canvas. The brand row lines up with the page header,
                // and opened over the page its hide button lands on the header toggle.
                cn(
                  "inset-y-0 start-0 pe-2 pt-[calc(var(--g)+--spacing(4))] pb-[calc(var(--g)+--spacing(2))]",
                  overlay
                    ? "bg-canvas w-64 ps-[calc(var(--g)+--spacing(4))] shadow-xl"
                    : "ps-2"
                )
              : cn(
                  "bg-glass ring-border-muted inset-y-2 start-2 rounded-[calc((var(--radius)+var(--spacing)*2)*var(--corner-scale))] p-2 shadow-(--shadow-frame) ring-1 backdrop-blur-xl",
                  overlay && "bg-muted shadow-xl"
                )
          )}
        >
          <SidebarPanel
            navigation={navigation}
            place={place}
            onHide={hide}
            hideAt={wide ? "end" : "start"}
          />
        </aside>
        <div
          inert={overlay}
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            inset &&
              cn(
                "bg-background ring-border-muted my-(--g) me-(--g) overflow-hidden shadow-(--shadow-frame) ring-1 transition-[margin,border-radius]",
                motion,
                // Beside the docked sidebar or its rail the container meets it; otherwise it holds the gutter on the left too.
                docked || rail ? "ms-0" : "ms-(--g)",
                "rounded-[calc(var(--radius)*var(--corner-scale))] @max-md:rounded-none @max-md:shadow-none @max-md:ring-0",
                // At a gutter of 0 the container meets the window's edges and squares off there.
                flush && "rounded-e-none",
                flush && !docked && !rail && "rounded-s-none"
              )
          )}
        >
          {header}
          <div className="min-h-0 flex-1">{children}</div>
        </div>
      </div>
    </SidebarContext.Provider>
  );
}
