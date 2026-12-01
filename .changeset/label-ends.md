---
"@outfitter/parks": minor
---

Labels end by one rule everywhere. Buttons, toggles, segments and badges now share `labelEnds` (from `#lib/size`): a label ends at `max((h − 1cap) / 2, --label-end-floor × 1cap)` from the edge, the same on rectangles and pills. Text on short controls, such as a 20px badge, gets more room at the ends; taller buttons are unchanged. Badge drops its own corner-cut padding, and the unused `--corner-cut` theme variable is removed. Tune the floor with `--label-end-floor` (default 1.1).
