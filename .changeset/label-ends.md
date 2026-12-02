---
"@outfitter/parks": minor
---

Labels end by one rule everywhere. Buttons, toggles, segments and badges now share `labelEnds` (from `#lib/size`): a label ends at `max((h − 1cap) / 2 + curve, --label-end-floor × 1cap)` from the edge. `curve` gives a label alone on a pill part of the round end back, `--label-end-curve × (1 − π/4) × h/2`; it is 0 on rectangles and when a glyph, dot or remove button sits at the end. Text on short controls, such as a 20px badge, gets more room at the ends, and text-only pill buttons get a little more. Badge drops its own corner-cut padding, and the unused `--corner-cut` theme variable is removed. Tune with `--label-end-floor` (default 1.1) and `--label-end-curve` (default 0.5). Count badges keep their fixed padding.
