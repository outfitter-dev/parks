"use client";

import { toast, Toaster } from "@outfitter/parks/components/toast";
import { isPaletteName, paletteNames } from "@outfitter/parks/lib/palette";
import {
  compileTheme,
  isControlStep,
  presets,
} from "@outfitter/parks/lib/theme";

import "dialkit/styles.css";
import type { Mode, PresetId, PresetValues } from "@outfitter/parks/lib/theme";
import { DialRoot, useDialKitController } from "dialkit";
import type { DialConfig } from "dialkit";
import { useEffect, useMemo, useRef } from "react";

import { defaultShell, isShellStyle, setShell } from "#lib/shell";

const start = presets.outfitter.values;

/**
 * Saved panel tweaks are keyed by the panel config they were made against,
 * every default included, so changing a default (say the control height)
 * drops stale tweaks instead of quietly overriding the new value.
 */
function defaultsKey(): string {
  const text = JSON.stringify(config);
  let hash = 0;
  for (const char of text) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 2_147_483_647;
  }
  return `parks-showcase-theme-${hash.toString(36)}`;
}

const config = {
  loadDefault: { type: "action", label: `Load ${presets.outfitter.label}` },
  loadLinear: { type: "action", label: `Load ${presets.linear.label}` },
  mode: {
    type: "select",
    options: ["system", "light", "dark"],
    default: "system",
  },
  shell: {
    style: {
      type: "select",
      options: [
        { value: "inset", label: "Inset (web)" },
        { value: "floating", label: "Floating (Apple)" },
      ],
      default: defaultShell.style,
    },
    gutter: [defaultShell.gutter, 0, 16, 1],
  },
  shape: {
    radius: [start.shape.radius, 0, 24, 1],
    pad: [start.shape.pad, 4, 32, 1],
    panelPad: [start.shape.panelPad, 2, 24, 1],
    textInset: [start.shape.textInset, 0, 1, 0.05],
    control: {
      type: "select",
      options: [
        { value: "sm", label: "sm (28px)" },
        { value: "default", label: "default (32px)" },
        { value: "lg", label: "lg (36px)" },
      ],
      default: start.shape.control,
    },
    field: [start.shape.field, 0, 24, 1],
    smooth: [start.shape.smooth, 1, 4, 0.1],
  },
  type: {
    font: {
      type: "select",
      options: [
        { value: "allo", label: "Allo" },
        { value: "inter", label: "Inter" },
      ],
      default: start.type.font,
    },
    size: [start.type.size, 12, 16, 0.5],
    rond: [start.type.rond, 0, 100, 1],
    mono: {
      type: "select",
      options: [{ value: "jetbrains", label: "JetBrains Mono" }],
      default: start.type.mono,
    },
  },
  color: {
    brand: {
      type: "select",
      options: paletteNames.map((name) => ({ value: name, label: name })),
      default: start.color.brand,
    },
    primary: {
      type: "select",
      options: [
        { value: "ink", label: "Ink" },
        { value: "brand", label: "Brand" },
      ],
      default: start.color.primary,
    },
    hue: [start.color.hue, 0, 360, 1],
    tint: [start.color.tint, 0, 0.03, 0.001],
    border: [start.color.border, 0, 1, 0.05],
    shadow: [start.color.shadow, 0, 4, 0.5],
  },
  copy: { type: "action", label: "Copy tokens" },
} satisfies DialConfig;

const presetActions: Record<string, PresetId> = {
  loadDefault: "outfitter",
  loadLinear: "linear",
};

function isMode(value: string): value is Mode {
  return value === "system" || value === "light" || value === "dark";
}

async function copyTokens(css: string) {
  try {
    await navigator.clipboard.writeText(css);
    toast.success("Theme tokens copied", { id: "copy-theme" });
  } catch {
    toast.error("Couldn’t copy tokens. Allow clipboard access and try again.", {
      id: "copy-theme",
    });
  }
}

export function ThemeController() {
  const cssRef = useRef("");
  const setValuesRef = useRef<((next: PresetValues) => void) | null>(null);
  // Presets load only from an explicit click. Watching a select value would
  // also fire when DialKit restores saved values on reload and wipe edits.
  const dial = useDialKitController("Theme", config, {
    persist: { key: defaultsKey() },
    onAction: (action) => {
      if (action === "copy") {
        void copyTokens(cssRef.current);
        return;
      }
      const preset = presetActions[action];
      if (preset) {
        setValuesRef.current?.(presets[preset].values);
      }
    },
  });
  const { values, setValues } = dial;
  setValuesRef.current = setValues;

  const tokens: PresetValues = {
    shape: {
      ...values.shape,
      control: isControlStep(values.shape.control)
        ? values.shape.control
        : start.shape.control,
    },
    type: {
      font: values.type.font === "inter" ? "inter" : "allo",
      size: values.type.size,
      rond: values.type.rond,
      mono: "jetbrains",
    },
    color: {
      ...values.color,
      // Saved settings from before the palette select hold a colour string.
      brand: isPaletteName(values.color.brand)
        ? values.color.brand
        : start.color.brand,
      primary: values.color.primary === "brand" ? "brand" : "ink",
    },
  };
  const css = useMemo(() => compileTheme(tokens), [JSON.stringify(tokens)]);
  cssRef.current = css;

  const shellStyle = isShellStyle(values.shell.style)
    ? values.shell.style
    : defaultShell.style;
  useEffect(() => {
    setShell({ style: shellStyle, gutter: values.shell.gutter });
  }, [shellStyle, values.shell.gutter]);

  const mode = isMode(values.mode) ? values.mode : "system";
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    if (mode !== "system") {
      root.classList.add(mode);
    }
  }, [mode]);

  return (
    <>
      <style id="workbench-theme" dangerouslySetInnerHTML={{ __html: css }} />
      <Toaster className="bottom-24 sm:inset-s-4 sm:inset-e-auto" />
      <DialRoot
        productionEnabled
        defaultOpen={false}
        position="bottom-right"
        theme="system"
      />
    </>
  );
}
