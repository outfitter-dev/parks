---
"@outfitter/parks": patch
---

Tighten corner geometry and component polish:

- Use concentric `frame` radii in `Command` and `CommandDialog` instead of hardcoded `rounded-xl!` overrides.
- Scale `AttachmentActions` vertical corner offsets from `--attachment-pad` with logical `end-` alignment.
- Publish `--corner-r` on `StatusDot` so corner-seated dots align concentrically in `CardAction`.
- Match bottom padding to `--inset` when `CardContent` ends a card with text-column-aligned form or choice controls.
