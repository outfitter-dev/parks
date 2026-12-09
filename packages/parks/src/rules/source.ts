/**
 * The Parks source rules: what an app's components may write in class names
 * so they stay on the theme in light and dark. Each rule finds offending
 * text; `checkSource` reports it with a line number. A line can opt out of
 * one rule with a `parks-ignore <rule>` comment on it or on the line above,
 * with a reason after the rule name.
 */

import { buttonGroups } from "#rules/button-groups";

type Rule = {
  id: string;
  message: string;
  find: (
    text: string,
    raw?: string
  ) => Iterable<{ index: number; match: string }>;
};

type Violation = {
  rule: string;
  message: string;
  line: number;
  match: string;
};

function matches(pattern: RegExp) {
  return function* find(text: string) {
    for (const found of text.matchAll(pattern)) {
      yield { index: found.index, match: found[0] };
    }
  };
}

/** A colour utility with an opacity modifier, such as bg-foreground/10. Text sizes with a line height (text-xs/5) are not colours. */
const colourOpacity =
  /\b(?:bg|text|border|ring|fill|stroke|outline|shadow|from|via|to|divide|decoration|caret|accent|placeholder)-(?!(?:xs|sm|base|lg|\d?xl)\/)[a-z][a-z0-9-]*\/\d+\b/gu;

const paletteNames =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

const lengthUnit = String.raw`\d+(?:\.\d+)?(?:px|rem|em|ch|ex|vw|vh|vmin|vmax|pt|pc|cm|mm|in)\b`;
const lengthInBrackets = new RegExp(
  String.raw`\[[^\]\n]*${lengthUnit}[^\]\n]*\]`,
  "gu"
);
const hairline = new Set(["1px", "2px"]);

/**
 * Bracketed lengths other than 1px and 2px hairlines.
 * @yields {{ index: number; match: string }} each offending bracket value
 */
function* literalLengths(text: string) {
  for (const found of text.matchAll(lengthInBrackets)) {
    const lengths = found[0].match(new RegExp(lengthUnit, "gu")) ?? [];
    if (lengths.some((length) => !hairline.has(length))) {
      yield { index: found.index, match: found[0] };
    }
  }
}

/** A Button's opening tag, allowing JSX-valued props such as render={<a />}. */
const buttonTag = /<Button\b(?:[^>{]|\{(?:[^{}]|\{[^{}]*\})*\})*>/gu;
const nearby = 400;

function variantOf(tag: string) {
  return /\bvariant=(?:\{\s*)?["'`](?<variant>[a-z-]+)["'`]/u.exec(tag)?.groups
    ?.variant;
}

/** Partners an outline Button may stand beside: solid (and its aliases) or secondary. */
const partners = new Set([
  undefined,
  "solid",
  "default",
  "destructive",
  "secondary",
]);

/**
 * An outline Button outside a ButtonGroup with no solid or secondary Button near it.
 * @yields {{ index: number; match: string }} each lone outline Button tag
 */
function* loneOutlineButtons(text: string) {
  const groups = buttonGroups(text);
  const tags = Array.from(text.matchAll(buttonTag), (found) => ({
    index: found.index,
    tag: found[0],
    variant: variantOf(found[0]),
  }));
  for (const { index, tag, variant } of tags) {
    if (
      variant !== "outline" ||
      groups.some((group) => index > group.start && index < group.end)
    ) {
      continue;
    }
    const paired = tags.some(
      (other) =>
        other.index !== index &&
        Math.abs(other.index - index) < nearby &&
        partners.has(other.variant)
    );
    if (!paired) {
      yield { index, match: tag };
    }
  }
}

const colourFunctions = /\b(?:oklch|oklab|lab|lch|hsla?|hwb|rgba?|color)\(/giu;
/** A hex colour, but not a fragment link or id such as href="#add". */
const hexColour =
  /(?<!(?:href|to|id|src|htmlFor|aria-[a-z]+)=["'`])(?<![\w&/])#[0-9a-f]{3,8}\b(?![\w-])/giu;
/** A named colour as a style value: color: "red". */
const namedColour =
  /\b(?:color|background|backgroundColor|borderColor|outlineColor|fill|stroke)\s*:\s*["'`](?!var\(|currentColor|transparent|inherit|initial|unset)[a-z]+["'`]/giu;

function* literalColours(text: string) {
  for (const pattern of [colourFunctions, hexColour, namedColour]) {
    for (const found of text.matchAll(pattern)) {
      yield { index: found.index, match: found[0] };
    }
  }
}

/**
 * A JSX opening tag. Quoted strings and brace expressions (two levels deep,
 * enough for render={<Button />} or cnState(...) inside className={...}) are
 * skipped whole, so a `>` inside them doesn't end the tag.
 */
const openingTag =
  /<[A-Za-z][\w.]*\b(?:[^>{"'`]|"[^"]*"|'[^']*'|`[^`]*`|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*>/gu;
/** A lead or action slot, by component name, data-slot or shared header class. */
const cornerSlot =
  /^<\w*(?:Lead|Action)\b|data-slot=(?:\{\s*)?["'`][\w-]+-(?:lead|action)["'`]|\bheader(?:Lead|Action)\b/u;
/** The className attribute's value, quoted or braced. */
const classAttribute =
  /\bclassName=(?:"[^"]*"|'[^']*'|`[^`]*`|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})/u;
/**
 * An inset utility that pads the element itself. Variants are allowed
 * (md:ps-inset still pads the slot) unless one targets descendants (*:, **:
 * or an arbitrary [&...] selector).
 */
const insetUtility =
  /(?<![\w:\]*!-])(?<variants>(?:[\w-]+:|\[[^\]\s]*\]:)*)!?(?:ps|pe|px)-inset!?(?![\w-])/gu;

/**
 * A text inset on a corner slot. Frames pad evenly so a box in a corner
 * (a lead mark or avatar, an action button) shares the corner's centre;
 * only text adds --inset. Reports the inset class itself, so a parks-ignore
 * comment goes on the line that carries it.
 * @yields {{ index: number; match: string }} each inset class on a corner slot
 */
function* insetsOnCornerSlots(text: string) {
  for (const tag of text.matchAll(openingTag)) {
    if (!cornerSlot.test(tag[0])) {
      continue;
    }
    const attribute = classAttribute.exec(tag[0]);
    if (!attribute) {
      continue;
    }
    for (const found of attribute[0].matchAll(insetUtility)) {
      const variants = found.groups?.variants ?? "";
      if (/(?:^|:)\*{1,2}:|\[&/u.test(variants)) {
        continue;
      }
      yield {
        index: tag.index + attribute.index + found.index,
        match: found[0],
      };
    }
  }
}

/**
 * A brand or primary outline, or a primary fill, under a selected, checked, indeterminate or
 * pressed state. The state may sit behind other variants (`has-`, `group-`,
 * `peer-`), carry a group name (`group-data-checked/choice:`) or spell its
 * value out (`data-[selected=true]:`, `data-[state=on]:`). A negated state
 * (`not-data-checked:`, `not-has-data-checked:`) is not a selection.
 */
const selectionState = String.raw`(?<!\bnot-(?:[a-z]+-)*)(?:data-(?:selected|checked|indeterminate|pressed)|data-\[(?:selected|checked|indeterminate|pressed)\]|data-\[(?:state=(?:selected|checked|indeterminate|on)|(?:selected|checked|pressed)=true)\]|aria-(?:selected|checked|pressed)|aria-\[(?:selected|checked|pressed)=true\])(?:\/[\w-]+)?:`;
/** Any further variants, then the outline utility itself. */
const selectionUtility =
  /(?:[^\s"'`]*:)?(?:inset-ring|(?:ring|border|outline)(?:-(?:[trblxyse]|[bi][se]))?)-(?:brand|primary)(?![\w-])/u;
/** A primary fill or its foreground under the same states. */
const selectionFill =
  /(?:[^\s"'`]*:)?(?:bg-primary|text-primary-foreground)(?![\w-])/u;
const selectionOutline = new RegExp(
  String.raw`\b${selectionState}(?:${selectionUtility.source}|${selectionFill.source})`,
  "gu"
);

/**
 * A fill under a selected, checked or pressed state that is not one of the
 * fills Parks uses for that: `fill` for a chosen row, item or toggle
 * (`fill-strong` on hover), `selection` for a checked control (the selection-colour rule reports `primary`), `accent` for the
 * highlighted command row, `tab-active` for a segment, and the Questionnaire's
 * brand and tone fills.
 */
const selectedFillUtility =
  /(?:[^\s"'`]*:)?bg-(?!(?:fill|fill-strong|selection|primary|accent|tab-active|brand|brand-fill|tone|transparent|switch-thumb-on)(?![\w-]))[a-z][\w-]*/u;
const selectedFill = new RegExp(
  String.raw`\b${selectionState}${selectedFillUtility.source}`,
  "gu"
);

/**
 * A hand-built keyboard focus indicator: a ring (bare or with a width), the ring or focus-ring
 * colour, or an outline, under any variant that names focus
 * (`focus-visible:`, `focus-within:`, `has-[:focus-visible]:`). Turning one
 * off (`ring-0`, `outline-none`) and recolouring one for a tone
 * (`ring-invalid-ring`) are not indicators. A pseudo-element's own border
 * (`focus-visible:after:border-ring`) is left alone.
 */
const focusIndicator =
  /[^\s"'`]*focus[^\s"'`]*:(?<!(?:after|before):)(?:ring|ring-[1-9]\d*|ring-(?:focus-)?ring|border-ring|outline|outline-[1-9]\d*|outline-offset-\d+|outline-(?:focus-)?ring)(?![\w-])/gu;

const uiEmoji =
  /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:[\u{1F3FB}-\u{1F3FF}]|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?))*/gu;

const decorativeGradient =
  /\b(?:bg-(?:gradient|linear)-to-[a-z]+|bg-(?:radial|conic)(?![\w-])|(?:linear|radial|conic)-gradient\()/gu;

const tacticalEyebrowPattern =
  /^\s*(?:\d{2}[ \t]*(?:\/\/|[—–-])[ \t]*[A-Z][A-Z0-9_-]+|\/\/[ \t]*(?:\d{2}[ \t]*[—–-][ \t]*)?[A-Z][A-Z0-9_-]{2,})/u;

/** Scans quoted strings and JSX text nodes on raw source, skipping JS comments. */
const jsxTextOrString =
  /\/\*[\s\S]*?\*\/|^[ \t]*\/\/[^\n]*|"(?<dq>(?:\\.|[^"\\\n])*)"|'(?<sq>(?:\\.|[^'\\\n])*)'|`(?<tpl>(?:\\.|[^`\\])*)`|>(?<jsx>[^<>\n{}]+)</gmu;

function* tacticalEyebrows(code: string, raw = code) {
  for (const found of raw.matchAll(jsxTextOrString)) {
    const { groups } = found;
    const text = groups?.dq ?? groups?.sq ?? groups?.tpl ?? groups?.jsx;
    if (!text) {
      continue;
    }
    const hit = tacticalEyebrowPattern.exec(text);
    if (hit) {
      const prefixOffset = found[0].indexOf(text);
      const trimmed = hit[0].trimStart();
      const trimOffset = hit[0].length - trimmed.length;
      yield {
        index: found.index + prefixOffset + trimOffset,
        match: trimmed,
      };
    }
  }
}

const liveBadgeOrDot =
  /<(?:Badge|StatusDot)\b(?:[^>{]|\{(?:[^{}]|\{[^{}]*\})*\})*>/gu;
const hasStaticLiveProp = /\blive(?:\s*=\s*\{\s*true\s*\})?(?=[\s/>])/u;
const labelProp = /\blabel=(?:\{\s*)?["'`](?<label>[^"'`]+)["'`]/u;
const settledStateLabel =
  /^(?:synced|in sync|active|verified|ready|connected|saved|done|complete|completed|idle|healthy|online|ok|system ready)$/iu;

function* steadyLiveBadges(text: string) {
  for (const found of text.matchAll(liveBadgeOrDot)) {
    const [tag] = found;
    if (!hasStaticLiveProp.test(tag)) {
      continue;
    }
    let label: string | undefined;
    if (tag.startsWith("<StatusDot")) {
      label = labelProp.exec(tag)?.groups?.label?.trim();
    } else if (!tag.endsWith("/>")) {
      const start = found.index + tag.length;
      const end = text.indexOf("</Badge>", start);
      if (end !== -1) {
        const inner = text
          .slice(start, end)
          .replaceAll(/<[^>]+>/gu, " ")
          .replaceAll(/\s+/gu, " ")
          .trim();
        if (inner && !inner.includes("{")) {
          label = inner;
        }
      }
    }
    if (label && settledStateLabel.test(label)) {
      yield { index: found.index, match: `${tag} (${label})` };
    }
  }
}

const rules: readonly Rule[] = [
  {
    id: "colour-opacity",
    message:
      "Use a translucent colour role (fill-subtle, border-muted, …) instead of a /NN opacity.",
    find: matches(colourOpacity),
  },
  {
    id: "dark-variant",
    message:
      "Put light and dark values in one token with light-dark(); don't restate colours under dark:.",
    find: matches(/\bdark:[^\s"'`]+/gu),
  },
  {
    id: "selection-colour",
    message:
      "Use the selection role (ring-selection, border-selection, bg-selection, text-selection-foreground) for a selected or checked state.",
    find: matches(selectionOutline),
  },
  {
    id: "selected-fill",
    message:
      "Use bg-fill for a selected or pressed row, item or toggle, and bg-selection for a checked control.",
    find: matches(selectedFill),
  },
  {
    id: "focus-indicator",
    message:
      "Use focus-ring (a bordered control), focus-ring-sm (a row or small button) or focus-outline (text) under the focus variant.",
    find: matches(focusIndicator),
  },
  {
    id: "literal-colour",
    message: "Use a colour role, not a literal colour.",
    find: literalColours,
  },
  {
    id: "palette-colour",
    message: "Use a colour role, not a palette step such as red-500.",
    find: matches(
      new RegExp(
        String.raw`\b(?:bg|text|border|ring|fill|stroke|outline|shadow|from|via|to|divide|decoration|caret|accent|placeholder)-(?:white|black|(?:${paletteNames})-\d+)\b`,
        "gu"
      )
    ),
  },
  {
    id: "literal-length",
    message:
      "Use the Tailwind scale or a token; only 1px and 2px hairlines may be literal.",
    find: literalLengths,
  },
  {
    id: "lone-outline-button",
    message:
      'Pair an outline Button with a solid one, place it in a ButtonGroup, or use variant="secondary" on its own.',
    find: loneOutlineButtons,
  },
  {
    id: "inset-on-corner-slot",
    message:
      "A lead or action sits at the frame's even padding to share its corner; only text takes ps-/px-/pe-inset.",
    find: insetsOnCornerSlots,
  },
  {
    id: "ui-emoji",
    message:
      "Use a Solar icon or plain text instead of emoji in UI copy and controls.",
    find: matches(uiEmoji),
  },
  {
    id: "decorative-gradient",
    message: "Use a flat colour role instead of a decorative gradient.",
    find: matches(decorativeGradient),
  },
  {
    id: "tactical-eyebrow",
    message:
      "Use plain words with SectionHeader, GroupLabel or text-ui-label instead of decorative numbered or slash prefixes.",
    find: tacticalEyebrows,
  },
  {
    id: "steady-live-badge",
    message:
      "Reserve live pulsing for active in-flight work; settled states should stay static or be omitted.",
    find: steadyLiveBadges,
  },
];

function lineOf(text: string, index: number) {
  let line = 1;
  for (let at = 0; at < index; at += 1) {
    if (text.codePointAt(at) === 10) {
      line += 1;
    }
  }
  return line;
}

function ignored(lines: readonly string[], line: number, rule: string) {
  const marker = new RegExp(String.raw`parks-ignore\s+${rule}\b`, "u");
  return (
    marker.test(lines[line - 1] ?? "") || marker.test(lines[line - 2] ?? "")
  );
}

// Strings come first in the alternation, so a `//` inside one (a URL) isn't read as a comment.
const stringOrComment =
  /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu;

/** Replaces comments with spaces, keeping offsets and line breaks, so prose in comments is not checked. */
function withoutComments(text: string) {
  return text.replaceAll(stringOrComment, (found) =>
    found.startsWith("/") ? found.replaceAll(/[^\n]/gu, " ") : found
  );
}

/** Every rule violation in one file's text, with its line. */
function checkSource(text: string, only?: readonly string[]): Violation[] {
  const lines = text.split("\n");
  const code = withoutComments(text);
  const active = only ? rules.filter((rule) => only.includes(rule.id)) : rules;
  const found: Violation[] = [];
  for (const rule of active) {
    const { find } = rule;
    for (const { index, match } of find(code, text)) {
      const line = lineOf(text, index);
      if (!ignored(lines, line, rule.id)) {
        found.push({ rule: rule.id, message: rule.message, line, match });
      }
    }
  }
  return found.toSorted((a, b) => a.line - b.line);
}

export { checkSource, colourOpacity, rules };
export type { Rule, Violation };
