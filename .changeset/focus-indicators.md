---
"@outfitter/parks": minor
---

Add the `focus-ring`, `focus-ring-sm` and `focus-outline` utilities for keyboard focus and the `invalid-ring` utility for invalid controls, and move every component to them. Anything focusable without its own indicator now gets the text outline in place of the browser's. An invalid field or button now strengthens its halo on focus, where before it looked the same focused or not. Attachment tiles, Combobox chip fields and radio choice cards no longer show two indicators at once. The source checker's new `focus-indicator` rule flags a hand-built focus ring or outline.
