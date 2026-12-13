/**
 * Read a component's interaction states from its real classes: the live
 * element's className, split into variants and mapped to colour roles with
 * the package's own `splitVariants` and `classUse`.
 */
import { classUse, splitVariants } from "@outfitter/parks/rules/catalog";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

export type StateKey =
  | "resting"
  | "hover"
  | "focus"
  | "pressed"
  | "invalid"
  | "disabled";

export const stateKeys: readonly StateKey[] = [
  "resting",
  "hover",
  "focus",
  "pressed",
  "invalid",
  "disabled",
];

export const stateLabels: Record<StateKey, string> = {
  resting: "Resting",
  hover: "Hover",
  focus: "Keyboard focus",
  pressed: "Selected or pressed",
  invalid: "Invalid",
  disabled: "Disabled",
};

export type Slot = "fill" | "label" | "edge" | "halo";

export type StateClass = {
  className: string;
  /** The colour roles it reads, with the slot each paints. */
  roles: { token: string; slot: Slot }[];
};

export type StateModel = {
  key: StateKey;
  classes: StateClass[];
  /** The role that paints the fill and the label in this state. */
  fill: string;
  label: string;
  edge?: string;
  halo?: string;
  /** Opacity from an `opacity-*` class, when one applies. */
  opacity?: number;
};

const pressedStates = new Set([
  "active",
  "aria-pressed",
  "aria-expanded",
  "aria-selected",
  "data-pressed",
  "data-selected",
]);

function stateFor(variants: readonly string[], tone: string): StateKey | null {
  for (const variant of variants) {
    const toneMatch = /^data-\[tone=([\w-]+)\]$/u.exec(variant);
    if (toneMatch && toneMatch[1] !== tone) {
      return null;
    }
    if (
      variant.startsWith("not-data-[tone=") &&
      variant.includes(`=${tone}]`)
    ) {
      return null;
    }
  }
  const plain = variants.filter(
    (variant) => !/^(?:data-\[tone=|not-data-\[tone=)/u.test(variant)
  );
  if (plain.some((variant) => /^(?:group|in|has|\[|\*)/u.test(variant))) {
    return null;
  }
  if (plain.length === 0) {
    return "resting";
  }
  if (plain.includes("hover")) {
    return "hover";
  }
  if (plain.some((variant) => variant.startsWith("focus"))) {
    return "focus";
  }
  if (
    plain.some((variant) => pressedStates.has(variant.split("-[")[0] ?? ""))
  ) {
    return "pressed";
  }
  if (plain.some((variant) => variant.startsWith("aria-invalid"))) {
    return "invalid";
  }
  if (plain.includes("disabled")) {
    return "disabled";
  }
  return null;
}

function slotOf(base: string): Slot | null {
  if (base.startsWith("bg-")) {
    return "fill";
  }
  if (base.startsWith("text-")) {
    return "label";
  }
  if (base.startsWith("border-")) {
    return "edge";
  }
  if (base.startsWith("ring-")) {
    return "halo";
  }
  return null;
}

/** Colour roles a class reads, through a Parks utility when it names one. */
function rolesOf(className: string, graph: TokenGraph): StateClass["roles"] {
  const use = classUse(className, graph);
  if (!use) {
    return [];
  }
  const bases = use.utility
    ? (graph.utilities.get(use.utility)?.applies ?? [])
    : [splitVariants(className).base];
  return bases.flatMap((base) => {
    const token = use.utility ? classUse(base, graph)?.token : use.token;
    const slot = slotOf(base);
    return token && slot ? [{ token, slot }] : [];
  });
}

export function readStates(
  className: string,
  graph: TokenGraph,
  tone: string
): StateModel[] {
  const grouped = new Map<StateKey, StateClass[]>(
    stateKeys.map((key) => [key, []])
  );
  for (const word of className.split(/\s+/u)) {
    if (word === "") {
      continue;
    }
    const key = stateFor(splitVariants(word).states, tone);
    if (key === null) {
      continue;
    }
    const roles = rolesOf(word, graph);
    const opacity = /^opacity-(\d+)$/u.test(splitVariants(word).base);
    if (roles.length > 0 || opacity || key !== "resting") {
      grouped.get(key)?.push({ className: word, roles });
    }
  }
  const pick = (key: StateKey, slot: Slot) =>
    grouped
      .get(key)
      ?.flatMap((entry) => entry.roles)
      .find((role) => role.slot === slot)?.token;
  const restingFill = pick("resting", "fill") ?? "--color-background";
  const restingLabel = pick("resting", "label") ?? "--color-foreground";
  return stateKeys.map((key) => {
    const classes = grouped.get(key) ?? [];
    const opacityClass = classes
      .map((entry) => /opacity-(\d+)$/u.exec(entry.className)?.[1])
      .find((value) => value !== undefined);
    return {
      key,
      classes:
        key === "resting"
          ? classes.filter((entry) => entry.roles.length)
          : classes,
      fill: pick(key, "fill") ?? restingFill,
      label: pick(key, "label") ?? restingLabel,
      edge: pick(key, "edge"),
      halo: pick(key, "halo"),
      opacity:
        opacityClass === undefined ? undefined : Number(opacityClass) / 100,
    };
  });
}
