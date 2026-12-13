"use client";

import { CloseIcon } from "@solar-icons/react/linear/close";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { StatusDot } from "#components/status-dot";
import { trimLabel } from "#lib/label";
import { mergeProps, renderComponent } from "#lib/render";
import type { RenderComponentProps } from "#lib/render";
import { labelEnds } from "#lib/size";
import { isTone } from "#lib/tone";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

/*
 * A small status label: the one place a status gets its colour.
 *
 * - `tone` is the colour (see #lib/tone); `variant` is the emphasis. Tint
 *   is the default: a soft fill with matching text, no edge. `solid` fills
 *   with the tone, `outline` sits on a chip with a tonal ring, `plain` is
 *   text only. `ring` adds a 1px tonal ring to any of them for badges that
 *   sit on busy surfaces.
 * - The older tone-as-variant values (`success`, `warning`, `info`,
 *   `destructive`, `neutral`) and shadcn's `default`/`secondary` still work
 *   and resolve to a tone plus `tint` or `solid`.
 * - Surface labels share the fill of inset panels.
 * - Shape is a rounded rectangle, except inside a card's action slot, where
 *   it becomes a pill that shares the card corner's centre. `shape="pill"`
 *   forces the pill anywhere. The card-action pill sets its radius and
 *   corner-shape directly: the theme draws anything whose class list
 *   contains "rounded-full" with round corners, so that string here would
 *   make every rectangle round.
 * - Spacing follows the optical model in docs/ui.md ("Optical spacing").
 *   The label ends where every control's label ends (`labelEnds` in
 *   #lib/size): the air above and below its capitals, but never less than
 *   about its own cap height. Rounded rectangles use 75% of that end space.
 * - A leading mark (`dot`, `live` or `icon`) sits as far in from the start
 *   edge as from the top and bottom, so on a pill it is concentric with the
 *   end cap and on a rectangle it is evenly inset. An icon's gap to the
 *   label is that inset. A dot's gap is 4, 6 or 8px at 16, 20 and 24px
 *   heights. A dot on a rectangle sits as far from the edge as from the
 *   label, or the small dot would drift toward the edge's side of a
 *   lopsided gap.
 * - `onDismiss` adds a trailing remove button, inset like a mark.
 * - The label is lifted a little (`label-lift`): centred on its capitals
 *   alone, a mostly lowercase label reads low. Counts stay centred.
 * - Counts default to a pill and show "99+" above `max`. A count is a
 *   centred numeral in a box at least `--badge-h` wide, not a label, so it
 *   keeps `px-1` instead of `labelEnds`.
 */
const badgeVariants = cva(
  `group/badge text-trim focus-visible:focus-ring aria-invalid:border-invalid-border aria-invalid:ring-invalid-ring relative inline-flex h-(--badge-h) w-fit max-w-full shrink-0 items-center justify-center gap-(--badge-gap) overflow-hidden border border-transparent [--end-h:var(--badge-h)] ${labelEnds} text-xs font-medium whitespace-nowrap transition-all [--badge-gap:calc((var(--badge-h)-(--spacing(3)))/2)] in-data-[slot=card-action]:rounded-[calc(var(--badge-h)/2)] in-data-[slot=card-action]:[--corner-r:calc(var(--badge-h)/2)] in-data-[slot=card-action]:[--end-density:1] in-data-[slot=card-action]:[--end-round:1] in-data-[slot=card-action]:[corner-shape:round] has-data-[icon]:[--end-alone:0] has-data-[icon=inline-end]:pe-[calc(var(--badge-gap)-1px)] has-data-[icon=inline-start]:ps-[calc(var(--badge-gap)-1px)] data-count:min-w-(--badge-h) data-count:px-1 data-dismiss:pe-[calc(var(--badge-dismiss-inset)-1px)] data-dismiss:[--end-alone:0] data-lead:ps-[calc(var(--badge-lead-inset)-1px)] data-lead:[--end-alone:0] [&>svg]:pointer-events-none [&>svg]:size-3!`,
  {
    variants: {
      variant: {
        tint: "bg-tone-fill text-tone-foreground [a]:hover:bg-tone-fill-hover",
        solid: "bg-tone text-tone-contrast [a]:hover:bg-tone-solid-hover",
        outline:
          "bg-chip text-tone-strong ring-tone-border data-[tone=neutral]:ring-chip-ring [a]:hover:bg-fill shadow-xs ring-1",
        plain: "text-tone-foreground bg-transparent",
        surface: "bg-panel-fill text-tone-foreground [a]:hover:bg-muted",
        ghost: "hover:bg-ghost-hover hover:text-muted-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      shape: {
        // --corner-r is the end radius a card corner seats against.
        rect: "rounded-xs [--corner-r:min(calc(var(--radius-step)*2),calc(var(--badge-h)/2))] [--end-density:0.75]",
        pill: "rounded-full [--corner-r:calc(var(--badge-h)/2)] [--end-round:1]",
      },
      ring: {
        true: "ring-tone-border ring-1",
        false: "",
      },
      // Code, paths and identifiers: tags, file chips, graph nodes.
      mono: {
        true: "font-mono font-normal",
        false: "",
      },
      // The control scale's names (#lib/size), at badge heights on the 4px
      // grid. sm matches default: it stays so a badge can take the size of
      // the control beside it.
      size: {
        xs: "[--badge-h:--spacing(4)]",
        sm: "[--badge-h:--spacing(5)]",
        default: "[--badge-h:--spacing(5)]",
        lg: "[--badge-h:--spacing(6)]",
      },
    },
    defaultVariants: {
      variant: "tint",
      size: "default",
      shape: "rect",
      ring: false,
      mono: false,
    },
  }
);

/**
 * A mark's even inset: as far from the start edge as from top and bottom
 * (measured from the outer edge; the padding takes off the 1px border). An
 * icon's gap to the label is the same inset.
 */
const markInset =
  "[--badge-lead-inset:calc((var(--badge-h)-var(--badge-mark))/2)]";
const iconGap = "[--badge-gap:var(--badge-lead-inset)]";
/** The space between a dot and its label: 4, 6 and 8px at 16, 20 and 24px. */
const dotGap =
  "[--badge-gap:--spacing(1.5)] data-[size=lg]:[--badge-gap:--spacing(2)] data-[size=xs]:[--badge-gap:--spacing(1)]";
/**
 * A dot on a rectangle sits as far from the edge as from its label. In a
 * card's action slot the badge is a pill, so the dot goes back to the
 * centre of the end cap.
 */
const dotInset =
  "[--badge-lead-inset:var(--badge-gap)] in-data-[slot=card-action]:[--badge-lead-inset:calc((var(--badge-h)-var(--badge-mark))/2)]";
/**
 * The remove button: its glyph box sits as far from the end as from top and
 * bottom, and as far from the label. Its hit area reaches the badge's edge.
 */
const badgeDismiss = {
  box: "[--badge-dismiss:--spacing(3)] data-[size=xs]:[--badge-dismiss:--spacing(2.5)] data-[size=lg]:[--badge-dismiss:--spacing(4)] [--badge-dismiss-inset:calc((var(--badge-h)-var(--badge-dismiss))/2)]",
  button:
    "focus-visible:focus-ring-sm relative ms-[calc(var(--badge-dismiss-inset)-var(--badge-gap))] grid size-(--badge-dismiss) shrink-0 cursor-default place-items-center rounded-full opacity-70 outline-none after:absolute after:-inset-(--badge-dismiss-inset) hover:opacity-100 focus-visible:opacity-100 [&>svg]:size-full",
};

const badgeLabelClass = "text-trim label-lift min-w-0";

type Emphasis = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

/** Older and shadcn variant names, kept as aliases for a tone plus emphasis. */
const variantAliases = {
  neutral: { tone: "neutral", variant: "tint" },
  default: { tone: "neutral", variant: "solid" },
  primary: { tone: "neutral", variant: "solid" },
  secondary: { tone: "neutral", variant: "tint" },
  success: { tone: "success", variant: "tint" },
  warning: { tone: "warning", variant: "tint" },
  info: { tone: "info", variant: "tint" },
  destructive: { tone: "destructive", variant: "tint" },
} as const satisfies Record<string, { tone: Tone; variant: Emphasis }>;

type BadgeVariant = Emphasis | keyof typeof variantAliases;

/** Splits a badge's `variant` into emphasis and, for an alias, its tone. */
function resolveBadge(
  variant: BadgeVariant | null | undefined,
  tone: Tone | undefined
) {
  const value = variant ?? "tint";
  if (value in variantAliases) {
    const alias = variantAliases[value as keyof typeof variantAliases];
    return { tone: tone ?? alias.tone, variant: alias.variant as Emphasis };
  }
  return { tone: tone ?? "neutral", variant: value as Emphasis };
}

type BadgeProps = Omit<RenderComponentProps<"span">, "render"> &
  Omit<VariantProps<typeof badgeVariants>, "variant"> & {
    /** The colour role. Defaults to neutral, or to the tone a legacy variant names. */
    tone?: Tone;
    /** Emphasis: tint (default), solid, outline, plain, surface, ghost, link. */
    variant?: BadgeVariant | null;
    /** A small dot in the tone's colour before the text. */
    dot?: boolean;
    /** The dot pulses softly: for running, live and recording states. */
    live?: boolean;
    /** Any glyph before the text (an icon, a loader), drawn at 12px. */
    icon?: ReactNode;
    /** The highest count shown in full; above it the badge reads max+. */
    max?: number;
  } & (
    | {
        /** Makes it a round count: the number in place of the text. */
        count?: number;
        render?: RenderComponentProps<"span">["render"];
        onDismiss?: never;
        dismissLabel?: never;
      }
    | {
        count?: never;
        render?: never;
        /** Adds a native remove button inside a noninteractive badge. */
        onDismiss: () => void;
        /** Defaults to "Remove {label}". Name badges with rich or ambiguous text. */
        dismissLabel?: string;
      }
  );

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

/** 7 · 1,234 · 99+: whole numbers, never below zero, in the reader's digits. */
function formatCount(count: number, max: number) {
  const n = Math.max(0, Math.floor(count));
  const top = Math.max(0, Math.floor(Number.isFinite(max) ? max : 99));
  if (n <= top) {
    return formatNumber(n);
  }

  return (
    <span className="inline-flex items-center gap-px">
      <span className="text-trim">{formatNumber(top)}</span>
      <span className="sr-only">+</span>
      <span
        aria-hidden
        className="grid size-[0.65cap] shrink-0 place-items-center before:w-full before:border-t before:[grid-area:1/1] after:h-full after:border-s after:[grid-area:1/1]"
      />
    </span>
  );
}

type BadgeLead = "dot" | "icon" | null;

function resolveBadgeLead({
  isCount,
  dot,
  live,
  icon,
}: {
  isCount: boolean;
  dot?: boolean;
  live?: boolean;
  icon?: ReactNode;
}): BadgeLead {
  if (isCount) {
    return null;
  }
  if (dot || live) {
    return "dot";
  }
  if (icon !== null && icon !== undefined && icon !== false) {
    return "icon";
  }
  return null;
}

function renderBadgeLead({
  lead,
  tone,
  variant,
  live,
  icon,
}: {
  lead: "dot" | "icon";
  tone: Tone;
  variant: BadgeVariant;
  live?: boolean;
  icon?: ReactNode;
}) {
  if (lead === "dot") {
    return (
      <StatusDot
        data-slot="badge-dot"
        tone={tone}
        live={Boolean(live)}
        // On a solid fill the dot takes the text colour, or it would vanish.
        className={
          variant === "solid"
            ? "size-(--badge-mark) bg-current"
            : "size-(--badge-mark)"
        }
      />
    );
  }
  return (
    <span
      data-slot="badge-icon"
      aria-hidden
      className="grid size-(--badge-mark) shrink-0 place-items-center [&>svg]:size-full"
    >
      {icon}
    </span>
  );
}

function resolveDismissLabel(
  dismissLabel: string | undefined,
  children: ReactNode
) {
  const custom = dismissLabel?.trim();
  if (custom) {
    return custom;
  }
  if (typeof children === "string" || typeof children === "number") {
    const text = String(children).trim();
    if (text) {
      return `Remove ${text}`;
    }
  }
  return "Remove";
}

function badgeLeadClasses(lead: BadgeLead, shape: BadgeProps["shape"]) {
  if (lead === "dot") {
    return [
      "[--badge-mark:--spacing(1.5)]",
      dotGap,
      shape === "pill" ? markInset : dotInset,
    ];
  }
  if (lead === "icon") {
    return [
      "[--badge-mark:--spacing(3)] data-[size=lg]:[--badge-mark:--spacing(4)]",
      iconGap,
      markInset,
    ];
  }
  return [];
}

function hasBadgeChildren(children: ReactNode) {
  return (
    children !== null &&
    children !== undefined &&
    children !== false &&
    children !== ""
  );
}

function buildBadgeContent({
  isCount,
  count,
  max,
  lead,
  tone,
  variant,
  live,
  icon,
  label,
  dismissible,
  onDismiss,
  dismissLabel,
  children,
}: {
  isCount: boolean;
  count?: number;
  max: number;
  lead: BadgeLead;
  tone: Tone;
  variant: BadgeVariant;
  live?: boolean;
  icon?: ReactNode;
  label: ReactNode;
  dismissible: boolean;
  onDismiss?: () => void;
  dismissLabel?: string;
  children?: ReactNode;
}): ReactNode {
  let content: ReactNode = label;
  if (isCount && count !== undefined) {
    content = trimLabel(formatCount(count, max));
  } else if (lead) {
    content = (
      <>
        {renderBadgeLead({ lead, tone, variant, live, icon })}
        {label}
      </>
    );
  }

  if (dismissible && onDismiss) {
    content = (
      <>
        {content}
        <button
          type="button"
          data-slot="badge-dismiss"
          aria-label={resolveDismissLabel(dismissLabel, children)}
          onClick={(event) => {
            event.stopPropagation();
            onDismiss();
          }}
          className={badgeDismiss.button}
        >
          <CloseIcon aria-hidden />
        </button>
      </>
    );
  }
  return content;
}

function Badge({
  className,
  variant: variantProp,
  tone: toneProp,
  shape,
  size,
  mono,
  ring = false,
  dot,
  live,
  icon,
  count,
  max = 99,
  onDismiss,
  dismissLabel,
  children,
  render,
  ...props
}: BadgeProps) {
  const { tone, variant } = resolveBadge(
    variantProp,
    isTone(toneProp) ? toneProp : undefined
  );
  const isCount = typeof count === "number" && Number.isFinite(count);
  const lead = resolveBadgeLead({ isCount, dot, live, icon });
  if (!isCount && !lead && !hasBadgeChildren(children)) {
    // Nothing to say (no text, no count, no mark): no empty pill either.
    return null;
  }

  const dismissible = !isCount && onDismiss !== undefined;
  const content = buildBadgeContent({
    isCount,
    count,
    max,
    lead,
    tone,
    variant,
    live,
    icon,
    label: trimLabel(children, badgeLabelClass),
    dismissible,
    onDismiss,
    dismissLabel,
    children,
  });

  return renderComponent({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cnState(
          badgeVariants({
            variant,
            size,
            mono,
            shape: isCount && shape !== "rect" ? "pill" : shape,
            ring,
          }),
          "data-[tone=destructive]:focus-visible:ring-invalid-ring",
          ...badgeLeadClasses(lead, shape),
          dismissible && badgeDismiss.box,
          className
        ),
        children: content,
        ...{
          "data-tone": tone,
          "data-variant": variant,
          "data-size": size ?? "default",
        },
        ...(lead ? { "data-lead": lead } : {}),
        ...(isCount ? { "data-count": "" } : {}),
        ...(dismissible ? { "data-dismiss": "" } : {}),
      },
      props
    ),
    render: dismissible ? undefined : render,
    state: {
      slot: "badge",
      variant,
      tone,
    },
  });
}

export {
  Badge,
  badgeDismiss,
  badgeLabelClass,
  badgeVariants,
  resolveDismissLabel,
};
export type { BadgeProps, BadgeVariant };
