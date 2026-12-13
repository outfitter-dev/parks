---
"@outfitter/parks": patch
---

Keep solid brand and brand-primary labels readable on hover when a consumer overrides `--brand` with an arbitrary colour. Parks now derives the fallback hover fill away from the resolved `--brand-foreground` in both modes, while an explicit `--brand-hover-seed` still wins unchanged. No migration is required for palette themes or ink primary controls; consumers with custom colour seeds should run `parks contrast` against their compiled stylesheet to verify their complete theme.
