---
"@outfitter/parks": minor
---

Space buttons and badges by one optical model. A label's end space now matches the air above and below its capitals plus the area the rounded end cuts away, so pills and rectangles read the same. Button glyphs are 16/16/20/24px at the four heights with a gap equal to their inset, and `lg` labels are 16px. Buttons take `density="compact"` (or `--button-density` on a container) for dense rows. Badge heights move to the 4px grid: `sm` now draws at 20px (was 18px). Badge dot gaps are 4/6/8px, icon gaps match their inset, and leading marks sit 1px closer to the edge. Badges take `onDismiss` (and `dismissLabel`) for a trailing remove button. The theme adds a `--corner-cut` token that follows `--corner-smoothing`. Rectangular badges now draw the theme's smoothed corners; a card-action class had been forcing them round.
