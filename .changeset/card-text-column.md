---
"@outfitter/parks": patch
---

Fix `Separator`, the `ButtonGroup` separator, vertical `ToggleGroup` and `ScrollArea` scrollbars, which never matched Base UI's `data-orientation` attribute: horizontal separators drew with no height. `CardContent` now insets fields, choice cards, progress bars, textareas, selects and input groups to the card title's column, as it already did for inputs, and `Item size="xs"` rows placed straight in a card line up with the title.

`ItemDescription` in an `Item size="xs"` row shrinks to the small size only when the row also has a title, so a label-and-value row keeps its label at body size.
