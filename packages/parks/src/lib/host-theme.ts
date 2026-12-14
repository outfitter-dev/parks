/** Only the variables from MCP Apps hostContext.styles. No bridge or font CSS. */
type HostVariables = Readonly<Record<string, string | undefined>>;
type HostThemeOptions = { accent?: "host" | "blue" };

// A host may send valid CSS that depends on variables, attributes or resources
// outside this view. Accept literal values for specific properties only.
function literal(property: string, value?: string) {
  const text = typeof value === "string" ? value.trim() : "";
  if (
    !text ||
    text.length > 512 ||
    /[\\;{}@]|\/\*|(?:var|env|attr|url|light-dark|if)\(|\b(?:inherit|initial|unset|revert|revert-layer|currentcolor)\b/iu.test(
      text
    ) ||
    !CSS.supports(property, text)
  ) {
    return;
  }
  return text;
}

function pixels(value: string | undefined, min: number, max: number) {
  if (typeof value !== "string" || !/^\d+(?:\.\d+)?px$/u.test(value)) {
    return;
  }
  const n = Number(value.slice(0, -2));
  if (min <= n && n <= max) {
    return value;
  }
}

const typeScale = [
  ["text-xs", "xs", "--text-control-xs"],
  ["text-sm", "sm", "--text-control-small"],
  ["text-md", "base", "--text-ui"],
  ["text-lg", "lg"],
  ["heading-sm", "xl"],
  ["heading-md", "2xl"],
  ["heading-lg", "3xl"],
  ["heading-xl", "4xl"],
  ["heading-2xl", "5xl"],
  ["heading-3xl", "6xl"],
] as const;

function typography(vars: HostVariables, set: SetRole) {
  set("--font-ui", literal("font-family", vars["--font-sans"]));
  set("--font-code", literal("font-family", vars["--font-mono"]));
  for (const weight of ["normal", "medium", "semibold", "bold"]) {
    const name = `--font-weight-${weight}`;
    const value = vars[name];
    if (typeof value === "string" && /^[1-9]\d{2}$/u.test(value)) {
      set(name, value);
    }
  }
  for (const [role, step, control] of typeScale) {
    const name = `--font-${role}`;
    const size = pixels(
      vars[`${name}-size`],
      10,
      role.startsWith("heading") ? 96 : 24
    );
    const leading = literal("line-height", vars[`${name}-line-height`]);
    // Pair each size with its own leading, including unitless calc(a / b).
    if (!size || !leading) {
      continue;
    }
    set(`--text-${step}`, size);
    set(`--text-${step}--line-height`, leading);
    if (control) {
      set(control, size);
    }
    if (role === "text-md") {
      set("--text-control", size);
    }
  }
}

type SetRole = (name: string, value?: string) => void;

// Selection uses primary in standalone controls and brand in questionnaire
// lists. Keep both in sync without changing the surrounding app's palette.
function blueAccent(set: SetRole) {
  set("--primary", "light-dark(#0169cc, #83c3ff)");
  set("--primary-foreground", "light-dark(#fff, #0d0d0d)");
  set("--primary-hover", "light-dark(#004f99, #66b5ff)");
  set("--ring", "light-dark(#0169cc, #0285ff)");
  set("--info-fill", "light-dark(#e5f2ff, #0d273f)");
  set("--info-fill-hover", "light-dark(#cce6ff, #00284d)");
  set("--info-foreground", "light-dark(#004f99, #66b5ff)");
  set("--info-border", "var(--ring)");
  set("--brand", "var(--primary)");
  set("--brand-foreground", "var(--primary-foreground)");
  set("--brand-hover", "var(--primary-hover)");
  set("--brand-fill", "var(--info-fill)");
  set("--brand-fill-hover", "var(--info-fill-hover)");
  set("--brand-border", "var(--info-border)");
  set("--brand-strong", "var(--info-foreground)");
  set("--brand-on-tint", "var(--info-foreground)");
}

function colors(vars: HostVariables, set: SetRole, blue: boolean) {
  const read = (key: string) => literal("color", vars[`--color-${key}`]);
  const paper = read("background-primary");
  const ink = read("text-primary");
  if (paper && ink) {
    set("--background", paper);
    set("--foreground", ink);
    set("--card", paper);
    set("--card-foreground", ink);
    set("--muted-foreground", read("text-secondary"));
    set("--ghost-hover", read("background-tertiary"));
    set("--border", read("border-primary"));
    set("--input", read("border-primary"));
    set("--border-muted", read("border-secondary"));
  }

  const focus = read("ring-primary");
  const inverse = read("background-inverse");
  const contrast = read("text-inverse");
  // A host can personalize the ring, info border and tint independently.
  // Blue is an explicit accent policy and needs a real host colour group.
  const info = read("text-info");
  const fill = read("background-info");
  const useBlue =
    blue &&
    ((paper && ink) || focus || (inverse && contrast) || (info && fill));
  if (focus || useBlue) {
    set("--focus-ring", "color-mix(in srgb, var(--ring) 40%, transparent)");
  }
  if (useBlue) {
    blueAccent(set);
    return;
  }
  if (inverse && contrast) {
    set("--primary", inverse);
    set("--primary-foreground", contrast);
    // The mode root derives the list tint and hover from --brand. Keep the
    // shortcut on the same inverse pair as a standalone checked control.
    set("--brand", inverse);
    set("--brand-foreground", contrast);
    set("--brand-strong", "var(--foreground)");
    set("--brand-on-tint", "var(--foreground)");
  }
  set("--ring", focus);
  if (info && fill) {
    set("--info-foreground", info);
    set("--info-fill", fill);
    set("--info-border", read("border-info"));
  }
}

function shape(vars: HostVariables, set: SetRole) {
  const medium = pixels(vars["--border-radius-md"], 0, 32);
  const large = pixels(vars["--border-radius-lg"], 0, 32);
  if (medium && large) {
    set("--field-radius", medium);
    set("--radius", large);
    set("--corner-smoothing", "1");
    set("--corner-scale", "1");
  }
  const inner = pixels(vars["--border-radius-xs"], 0, 10);
  const outer = pixels(vars["--border-radius-xl"], 0, 32);
  if (
    inner &&
    outer &&
    Number(outer.slice(0, -2)) > Number(inner.slice(0, -2))
  ) {
    set("--host-radius-xs", inner);
    set("--host-radius-xl", outer);
  }
  set("--host-border-width", pixels(vars["--border-width-regular"], 1, 2));
  set("--shadow-frame", literal("box-shadow", vars["--shadow-md"]));
}

/**
 * Project one host snapshot onto a Parks root or a .light/.dark subtree.
 * Call the disposer before applying the next snapshot and on unmount.
 * The caller owns the mode class, the bridge and the lifetime of the view.
 */
export function applyHostTheme(
  target: HTMLElement,
  variables: HostVariables | undefined,
  { accent = "host" }: HostThemeOptions = {}
) {
  const { style } = target;
  const previous = new Map<string, { value: string; priority: string }>();
  const set: SetRole = (name, value) => {
    if (value === undefined) {
      return;
    }
    previous.set(name, {
      value: style.getPropertyValue(name),
      priority: style.getPropertyPriority(name),
    });
    style.setProperty(name, value);
  };
  if (variables) {
    colors(variables, set, accent === "blue");
    typography(variables, set);
    shape(variables, set);
  }
  return () => {
    for (const [name, { value, priority }] of previous) {
      style.setProperty(name, value, priority);
    }
    previous.clear();
  };
}
