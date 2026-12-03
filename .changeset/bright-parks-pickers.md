---
"@outfitter/parks": minor
---

Move menus, comboboxes, popovers, hover cards, tooltips, sheets and alert dialogs to UI SDK interactions while keeping Parks styling and named controls. Command keeps cmdk ranking and force-mounted items.

Menu and Alert Dialog content portal automatically; use `container` instead of the standalone portal parts. Use `onSelect` instead of `onClick` for menu actions so they also run on keyboard selection, and use `closeOnSelect` instead of `closeOnClick` to override dismissal. Combobox list children use the SDK's list state instead of the old Collection part, and chips take an explicit `value`. The chip list anchors automatically. Move popover hover timing to the root and pass an anchor element rather than a ref. Remove `TooltipProvider` and set any custom timing on `Tooltip`.
