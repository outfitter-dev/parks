---
"@outfitter/parks": minor
---

Solid buttons now use the theme’s light foreground at 95% with Screen blending in both modes. Bright fills darken by adjusting OKLCH lightness, including neutral primary buttons in dark mode. This also applies to the default and destructive aliases. Other button variants and badges retain their colours.

No prop changes are required. Review custom solid button colours and visual snapshots. Set `--button-solid`, `--button-solid-ink` and `--button-solid-hover` on the button to override its colours. Brand buttons still honour `--brand-hover-seed`. When mapping primary to brand by hand, also set `--primary-button-hover-seed: var(--brand-hover-seed)` to share an explicit hover. Recheck rest and hover with `parks contrast`.
