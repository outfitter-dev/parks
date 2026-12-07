---
"@outfitter/parks": minor
---

Add the `choice-box`, `choice-on` and `field-box` utilities and the `selection-foreground` colour role. Checkbox, Radio, Switch and Questionnaire choices take their checked colours from the `selection` role, and every text field, Select trigger and Input Group draws the same box. A selected table row now uses `fill`, like a selected Item or pressed Toggle. Dialog and Sheet share `DialogCloseButton`, and Menu, Select, Combobox and Tooltip popups share `listPopup`, `popupEnter` and `popupZoom` from `lib/overlay-frame`. The source checker's `selection-colour` rule now reports a primary fill under a checked state, and the new `selected-fill` rule reports a selected fill outside the shared set.
