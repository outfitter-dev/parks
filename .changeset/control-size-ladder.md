---
"@outfitter/parks": minor
---

Controls: a 4px size ladder with a new `xl`, defined once. Sizes are 24, 28, 32, 36 and 40px (`xs` to `xl`), and the Outfitter theme's control height drops from 34 to 32px, so default buttons, inputs and selects are 2px shorter. Each step now sets the height, glyph box and label size in one place (the `control-*` utilities, `--size-h`, `--size-glyph`, `--size-text`), and Button, Toggle, Input, Select and the segmented control read them. Button glyph boxes are 14, 16, 16, 16 and 20px, and the `lg` label goes back to 14px. Select chevrons and segment glyphs follow the same table, and segments use the button's end spacing. `icon-xl` is the new square size. `--control-density` replaces `--button-density`, which still works. `--icon-size` no longer sets a button's glyph; set `--size-glyph` instead.
