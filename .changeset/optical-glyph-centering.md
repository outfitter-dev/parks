---
"@outfitter/parks": minor
---

Glyphs: optical centering for Solar icons. Linear and bold glyphs that look off centre in their box (play and skip, chevrons and carets, arrows, and others) now shift slightly toward their optical centre, so they read as centred in square buttons and beside labels. The shifts come from a generated `glyphs.css` that `globals.css` imports, scale with the glyph, and leave diagonals alone. Tune a family with `--optical-media`, `--optical-caret`, `--optical-chevron` (3 by default), `--optical-arrow` and `--optical-other`, or set `--optical: 0` on an element to place the glyphs inside it by their box.
