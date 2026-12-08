---
"@outfitter/parks": minor
---

Complete the UI SDK migration and land design-system polish:

- **Drop `@base-ui/react` from runtime dependencies (`PARK-69`):** Move the remaining element-composition helpers (`Mark`, `Badge`, `EmptyTitle`, `ButtonGroupText`, `Card`/`CardTitle`/`CardTarget`, `SectionHeaderTitle`, `Item`/`ItemGroup`/`ItemTarget`) onto `@ui-sdk/react/primitive` via `@outfitter/parks/lib/render`, preserving router-link `preventDefault()` event-handler chaining.
- **Mixed-stack overlay coexistence & OTP autofill (`PARK-53`, `PARK-54`):** Isolate `Escape` propagation across Parks overlays so nested Parks and Base UI overlays dismiss independently without closing outer dialogs; add Chromium coexistence and formatted OTP autofill checks.
- **Shared close buttons, corner-seated offsets, and even `SelectList` inset (`PARK-68`):** Introduce `CloseButton` shared by `DialogCloseButton`, icon-only `ToastClose`, and `ComboboxClear`; place Dialog and Sheet close buttons via `corner-seat` on `frame`; even `SelectList` padding; extend `check:assemblies` across the showcase.
- **Advisory repeated class group detection (`PARK-44`):** Add deterministic repeated utility class group detection and `--json` output to `parks check` without changing exit codes.
- **Automatic `CardContent` text-column alignment (`PARK-40`):** Align bare text, direct prose blocks, and inline tag rows inside `CardContent` to the card title column automatically while preserving full-bleed media, tables, and lists.
- **Control size ladder for `Avatar` and theme default step (`PARK-16`):** Align `Avatar` sizes (`xs` through `xl`, 24–40px) with the shared control ladder and switch theme presets (`shape.control`) from free pixel heights to named ladder steps (`sm`, `default`, `lg`).
