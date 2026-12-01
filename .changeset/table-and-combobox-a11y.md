---
"@outfitter/parks": patch
---

Table row headers (`TableHead` in a body row) now follow their row: the last row drops its bottom border, and hover and selection fill them like data cells. Combobox gives its icon-only buttons accessible names: the open button is "Show options" (`triggerLabel` on `ComboboxInput`), the clear button is "Clear", and each chip's remove button is "Remove" plus the chip's text (`removeLabel` on `ComboboxChip`).
