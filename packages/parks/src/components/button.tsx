import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { trimLabel } from "#lib/label";
import { isTone } from "#lib/tone";
import type { Tone } from "#lib/tone";
import { cnState } from "#lib/utils";

/*
 * Shape and spacing follow one model (docs/ui.md, "Optical spacing"), so
 * every size, both shapes and the theme's control height stay in proportion:
 *
 * - --button-r is the end radius: half the height for a pill, and for a
 *   rect the theme radius grown with the button (a 28px button gets the
 *   theme radius less one step, taller ones add half the difference). It is
 *   the round-corner radius: --corner-scale applies once, where the corner
 *   is drawn.
 * - The label's end space matches the air above and below its capitals,
 *   t = (h - 1cap) / 2, on both shapes. Checked by eye against shadcn's
 *   sizes: adding back the corner cut on a round end read too loose, so
 *   the padding is t alone.
 * - A leading or trailing glyph sits as far in from the end as from the top
 *   and bottom: on a pill that is the centre of the end cap, on a rect an
 *   even inset. Its gap to the label is tighter, 0.6 of that inset, so the
 *   glyph and label read as one unit.
 * - Glyphs are 14, 16, 16, 16 and 20px at 24, 28, 32, 36 and 40px heights
 *   (xs to xl). Labels are 12px at xs, 13px at sm and 14px above.
 * - `density="compact"` (or --button-density on any container) scales the
 *   label's end space to 0.6 of t for dense rows. Glyphs keep their inset.
 * - The 1px in each calc is the transparent border.
 *
 * Colour and emphasis are separate: `tone` picks the colour role (see
 * #lib/tone) and `variant` the emphasis. `solid` fills with the tone (the
 * neutral solid is the primary button), `tint` is a soft tonal fill, and
 * outline, secondary, ghost and link keep their neutral chrome but take the
 * tone's text colour. shadcn's `default` and `destructive` stay as aliases
 * for the neutral solid and the destructive solid.
 *
 * Pill is the default. Rect fits a button embedded in a row or field; see
 * `rounded-inset-action` for one that sits concentric inside its row.
 */
const textPadding =
  "gap-[calc(0.6*var(--glyph-inset))] px-[calc(var(--button-density,1)*(var(--button-h)-1cap)/2-1px)] has-data-[icon=inline-start]:ps-[calc(var(--glyph-inset)-1px)] has-data-[icon=inline-end]:pe-[calc(var(--glyph-inset)-1px)]";

const buttonVariants = cva(
  `group/button text-trim focus-visible:border-ring focus-visible:ring-focus-ring aria-invalid:border-invalid-border aria-invalid:ring-invalid-ring inline-flex h-(--button-h) shrink-0 items-center justify-center border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none [--glyph-inset:calc((var(--button-h)-var(--glyph))/2)] [--glyph:var(--icon-size,--spacing(4))] focus-visible:ring-3 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--glyph)`,
  {
    variants: {
      variant: {
        solid: "bg-tone text-tone-contrast hover:bg-tone-solid-hover",
        tint: "bg-tone-fill text-tone-strong hover:bg-tone-fill-hover",
        outline:
          "border-control-outline-border bg-control-outline text-secondary-foreground hover:bg-control-outline-hover hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover hover:text-foreground aria-expanded:bg-secondary aria-expanded:text-foreground",
        ghost:
          "text-secondary-foreground hover:bg-ghost-hover hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      shape: {
        pill: "rounded-full [--button-r:calc(var(--button-h)/2)]",
        // A drawn corner never exceeds half the height: the browser clamps it.
        rect: "rounded-[calc(var(--button-r)*var(--corner-scale))] [--button-r:max(var(--radius-floor),calc(var(--radius)-var(--radius-step)+(var(--button-h)-(--spacing(7)))/2))]",
      },
      size: {
        default: `[--button-h:var(--control-h)] [--icon-size:--spacing(4)] ${textPadding}`,
        xs: `text-xs [--button-h:--spacing(6)] [--icon-size:--spacing(3.5)] ${textPadding}`,
        sm: `text-(length:--text-control-small) [--button-h:--spacing(7)] [--icon-size:--spacing(4)] ${textPadding}`,
        lg: `[--button-h:--spacing(9)] [--icon-size:--spacing(4)] ${textPadding}`,
        xl: `[--button-h:--spacing(10)] [--icon-size:--spacing(5)] ${textPadding}`,
        icon: "w-(--button-h) [--button-h:var(--control-h)] [--icon-size:--spacing(4)]",
        "icon-xs":
          "w-(--button-h) [--button-h:--spacing(6)] [--icon-size:--spacing(3.5)]",
        "icon-sm":
          "w-(--button-h) [--button-h:--spacing(7)] [--icon-size:--spacing(4)]",
        "icon-lg":
          "w-(--button-h) [--button-h:--spacing(9)] [--icon-size:--spacing(4)]",
        "icon-xl":
          "w-(--button-h) [--button-h:--spacing(10)] [--icon-size:--spacing(5)]",
      },
      // Compact scales the label's end space to 0.6 of the air around its
      // capitals. A container can set --button-density for all its buttons.
      density: {
        default: "",
        compact: "[--button-density:0.6]",
      },
    },
    compoundVariants: [
      // Small buttons in a group share the group's corners.
      {
        size: ["xs", "sm", "icon-xs", "icon-sm"],
        class: "in-data-[slot=button-group]:rounded-lg",
      },
      // Neutral chrome, tonal text: a red ghost or outline button.
      {
        variant: ["outline", "secondary", "ghost", "link"],
        class:
          "not-data-[tone=neutral]:text-tone-strong not-data-[tone=neutral]:hover:text-tone-strong not-data-[tone=neutral]:aria-expanded:text-tone-strong",
      },
    ],
    defaultVariants: {
      variant: "solid",
      shape: "pill",
      size: "default",
      density: "default",
    },
  }
);

type Emphasis = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;

/** shadcn's variant names, kept as aliases for a tone plus emphasis. */
const variantAliases = {
  default: { tone: "neutral", variant: "solid" },
  destructive: { tone: "destructive", variant: "solid" },
} as const satisfies Record<string, { tone: Tone; variant: Emphasis }>;

type ButtonVariant = Emphasis | keyof typeof variantAliases | "backdrop";

function resolveButton(
  variant: ButtonVariant | null | undefined,
  tone: Tone | undefined
) {
  const value = variant ?? "solid";
  if (value === "backdrop") {
    return { tone: tone ?? "neutral", variant: value };
  }
  if (value in variantAliases) {
    const alias = variantAliases[value as keyof typeof variantAliases];
    return { tone: tone ?? alias.tone, variant: alias.variant as Emphasis };
  }
  return { tone: tone ?? "neutral", variant: value as Emphasis };
}

type ButtonProps = ButtonPrimitive.Props &
  Omit<VariantProps<typeof buttonVariants>, "variant"> & {
    /** The colour role. Defaults to neutral, or to the tone an alias names. */
    tone?: Tone;
    /** Emphasis, or backdrop for a full-surface dismiss target. */
    variant?: ButtonVariant | null;
  };

function Button({
  className,
  variant: variantProp,
  tone: toneProp,
  size = "default",
  shape = "pill",
  density = "default",
  children,
  ...props
}: ButtonProps) {
  const { tone, variant } = resolveButton(
    variantProp,
    isTone(toneProp) ? toneProp : undefined
  );
  return (
    <ButtonPrimitive
      data-slot="button"
      data-tone={tone}
      data-variant={variant}
      className={cnState(
        variant === "backdrop"
          ? "bg-overlay animate-in fade-in-0 cursor-default duration-300 outline-none focus-visible:ring-3 focus-visible:ring-focus-ring"
          : buttonVariants({ variant, size, shape, density }),
        "data-[tone=destructive]:focus-visible:border-destructive-border data-[tone=destructive]:focus-visible:ring-invalid-ring",
        className
      )}
      {...props}
    >
      {trimLabel(children)}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
export type { ButtonProps, ButtonVariant };
