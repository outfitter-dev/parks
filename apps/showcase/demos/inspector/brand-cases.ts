import type { Edits } from "./model";

/** The custom-brand cases PARK-105 checks (scripts/check-brand-hover.ts). */
export const brandOnPrimary = {
  "--primary-seed": "var(--brand)",
  "--primary-foreground-seed": "var(--brand-foreground)",
  "--primary-hover-seed": "var(--brand-hover)",
  "--primary-button-hover-seed": "var(--brand-hover-seed)",
};
export const brandCases: { label: string; edits: Edits }[] = [
  ...[
    { brand: "#666666" },
    { brand: "#6357aa" },
    { brand: "#facc15" },
    { brand: "#f8f8f8", foreground: "#707070" },
    { brand: "#181818", foreground: "#888888" },
  ].map(({ brand, foreground }) => ({
    label: foreground ? `${brand} / ${foreground}` : brand,
    edits: {
      "--brand": brand,
      ...(foreground ? { "--brand-foreground": foreground } : {}),
      ...brandOnPrimary,
    },
  })),
  {
    label: "#666666, hover #222222",
    edits: {
      "--brand": "#666666",
      "--brand-hover-seed": "#222222",
      ...brandOnPrimary,
    },
  },
];
