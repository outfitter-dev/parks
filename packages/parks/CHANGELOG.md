# @outfitter/parks

## 0.17.0

### Minor Changes

- 8974a1b: Add Chart for a single numeric trend with theme tone roles, a zero baseline and an accessible disclosure of exact values. Categories are equally spaced in the supplied order. Empty series show an explicit message.
- dd9da6d: Add participant messages with avatar, metadata and action slots, plus a controlled MessageComposer built from InputGroup with Command/Control + Enter submission. Long links, names and metadata wrap within each row and replies preserve line breaks. Callers own mentions, sending, errors and draft persistence.
- db12d58: Add Footnote for short section and action notes, with small muted typography and CardContent text-column alignment.

### Patch Changes

- 346d356: Report missing explicit parks check targets with actionable text or JSON diagnostics while continuing to check valid targets.
- dd6724f: Document how to compose inline status, actionable errors and toast feedback, including request ownership, announcements, retry and focus behavior.
- 1563335: Include shared class recipes in `parks inspect` and `parks why` so components such as Tabs and Toggle Group report their focus styles.
- 73c3a98: Link the application check-adoption guide from the package README, covering explicit source targets, warning baselines and compiled theme checks in CI.

## 0.16.0

### Minor Changes

- 4e6981f: Opt into an MCP App host’s colors, type, corners and shadows with `applyHostTheme` from `@outfitter/parks/lib/host-theme`. Choose the host accent or a consistent blue, and restore the surrounding theme when the view closes.

## 0.15.0

### Minor Changes

- a2eba6e: Solid buttons now use the theme’s light foreground at 95% with Screen blending in both modes. Bright fills darken by adjusting OKLCH lightness, including neutral primary buttons in dark mode. This also applies to the default and destructive aliases. Other button variants and badges retain their colours.

  No prop changes are required. Review custom solid button colours and visual snapshots. Set `--button-solid`, `--button-solid-ink` and `--button-solid-hover` on the button to override its colours. Brand buttons still honour `--brand-hover-seed`. When mapping primary to brand by hand, also set `--primary-button-hover-seed: var(--brand-hover-seed)` to share an explicit hover. Recheck rest and hover with `parks contrast`.

## 0.14.0

### Minor Changes

- 083c828: Add experimental `parks search`, `parks inspect <component>` and `parks why <token|role|class>` commands. They read the installed package's own components, theme and guides, so a coding agent can find the right primitive, its variants and states, and trace a colour back to the theme seed before writing UI. Each prints text, or JSON with `--json`. `parks why` lists the components whose own classes read the property, and separately the components that inherit the change by rendering one of them, such as Dialog through Button.

  `parks why` explains the stylesheet's structure; it does not resolve colours or prove contrast, so keep running `parks contrast` on your compiled CSS.

  The token graph and component map behind them are importable as `@outfitter/parks/rules/tokens` and `@outfitter/parks/rules/catalog`. These modules and the command output are experimental and may change before 1.0.

  No migration is required, and nothing rendered changes.

## 0.13.1

### Patch Changes

- 5fa3855: Keep solid brand and brand-primary labels readable on hover when a consumer overrides `--brand` with an arbitrary colour. Parks now derives the fallback hover fill away from the resolved `--brand-foreground` in both modes, while an explicit `--brand-hover-seed` still wins unchanged. No migration is required for palette themes or ink primary controls; consumers with custom colour seeds should run `parks contrast` against their compiled stylesheet to verify their complete theme.

## 0.13.0

### Minor Changes

- 16bb977: `parks contrast` now accepts `--exceptions file.json` for reviewed, theme-specific contrast floors. Existing checks keep the default 4.5:1 requirement. If you parse the CLI output, update snapshots for the single-space pair names, three-decimal ratios and separate failure and exception counts.

## 0.12.3

### Patch Changes

- d4dd4f4: Raise normal-size solid and tinted control labels to WCAG 4.5:1 contrast at rest and on hover in every preset and mode.
- 3bf483d: Let the question legend name the QuestionnaireForm choice group without an extra label on its layout wrapper.
- 2979d92: Explain how to install the optional Playwright dependency when `parks contrast` cannot load it.
- 6c057b9: Use the stronger brand color for Prose links and thicken the underline on hover. Check link contrast on page and card backgrounds in `parks contrast`.

## 0.12.2

### Patch Changes

- 9e57dfa: Show Switch focus and invalid rings while keeping its normal border transparent.
- f45e623: Include version-matched authoring and UI guides in the package and link them from the installed README.
- dde688b: Give Combobox chip removal the same blank-name fallback and event isolation as dismissible Badges.

## 0.12.1

### Patch Changes

- 004ae8b: Make `parks check` fail with target guidance when it finds no source files, and report the checked file count in text and JSON output.
- e6b8af7: Disable Data Table selection controls for rows that cannot be selected and for pages with no eligible rows.

## 0.12.0

### Minor Changes

- 9755091: Add deterministic UI restraint rules to `parks check` (`ui-emoji`, `decorative-gradient`, `tactical-eyebrow`, and `steady-live-badge`) and document Parks screen-restraint and `text-ui-label` conventions in `docs/authoring.md` and `docs/ui.md`.

## 0.11.1

### Patch Changes

- a4a2ddd: Tighten corner geometry and component polish:

  - Use concentric `frame` radii in `Command` and `CommandDialog` instead of hardcoded `rounded-xl!` overrides.
  - Scale `AttachmentActions` vertical corner offsets from `--attachment-pad` with logical `end-` alignment.
  - Publish `--corner-r` on `StatusDot` so corner-seated dots align concentrically in `CardAction`.
  - Match bottom padding to `--inset` when `CardContent` ends a card with text-column-aligned form or choice controls.

## 0.11.0

### Minor Changes

- 837c326: Complete the UI SDK migration and land design-system polish:

  - **Drop `@base-ui/react` from runtime dependencies (`PARK-69`):** Move the remaining element-composition helpers (`Mark`, `Badge`, `EmptyTitle`, `ButtonGroupText`, `Card`/`CardTitle`/`CardTarget`, `SectionHeaderTitle`, `Item`/`ItemGroup`/`ItemTarget`) onto `@ui-sdk/react/primitive` via `@outfitter/parks/lib/render`, preserving router-link `preventDefault()` event-handler chaining.
  - **Mixed-stack overlay coexistence & OTP autofill (`PARK-53`, `PARK-54`):** Isolate `Escape` propagation across Parks overlays so nested Parks and Base UI overlays dismiss independently without closing outer dialogs; add Chromium coexistence and formatted OTP autofill checks.
  - **Shared close buttons, corner-seated offsets, and even `SelectList` inset (`PARK-68`):** Introduce `CloseButton` shared by `DialogCloseButton`, icon-only `ToastClose`, and `ComboboxClear`; place Dialog and Sheet close buttons via `corner-seat` on `frame`; even `SelectList` padding; extend `check:assemblies` across the showcase.
  - **Advisory repeated class group detection (`PARK-44`):** Add deterministic repeated utility class group detection and `--json` output to `parks check` without changing exit codes.
  - **Automatic `CardContent` text-column alignment (`PARK-40`):** Align bare text, direct prose blocks, and inline tag rows inside `CardContent` to the card title column automatically while preserving full-bleed media, tables, and lists.
  - **Control size ladder for `Avatar` and theme default step (`PARK-16`):** Align `Avatar` sizes (`xs` through `xl`, 24–40px) with the shared control ladder and switch theme presets (`shape.control`) from free pixel heights to named ladder steps (`sm`, `default`, `lg`).

## 0.10.0

### Minor Changes

- fb06f47: Add the `choice-box`, `choice-on` and `field-box` utilities and the `selection-foreground` colour role. Checkbox, Radio, Switch and Questionnaire choices take their checked colours from the `selection` role, and every text field, Select trigger and Input Group draws the same box. A selected table row now uses `fill`, like a selected Item or pressed Toggle. Dialog and Sheet share `DialogCloseButton`, and Menu, Select, Combobox and Tooltip popups share `listPopup`, `popupEnter` and `popupZoom` from `lib/overlay-frame`. The source checker's `selection-colour` rule now reports a primary fill under a checked state, and the new `selected-fill` rule reports a selected fill outside the shared set.

### Patch Changes

- fe3b55a: Tune Solar Linear strokes to the rendered icon size. A 16px glyph now has a 1.25px stroke, and a 20px glyph has a 1.5px stroke.

## 0.9.0

### Minor Changes

- ac4aa7a: Add the `focus-ring`, `focus-ring-sm` and `focus-outline` utilities for keyboard focus and the `invalid-ring` utility for invalid controls, and move every component to them. Anything focusable without its own indicator now gets the text outline in place of the browser's. An invalid field or button now strengthens its halo on focus, where before it looked the same focused or not. Attachment tiles, Combobox chip fields and radio choice cards no longer show two indicators at once. The source checker's new `focus-indicator` rule flags a hand-built focus ring or outline.

## 0.8.1

### Patch Changes

- d82a5be: Use primary selected rings and tighter header and footer spacing on Cards. Reduce label padding on rectangular badges while preserving the placement of marks and remove buttons. Card footer actions now group at the end: the CardFooter `align` prop is deprecated and ignored, so use `className="justify-between"` or `className="justify-start"` for another layout. Card headers with both meta and actions move those slots below the description on narrow cards.
- ee13e64: Use the shared Badge styling for selected Combobox chips and their remove buttons.
- ee13e64: Inset Select options vertically so the aligned popup covers the trigger edge when the first or last option is selected.
- ee13e64: Use the shared primary selection colour for Card, Field choice, and Questionnaire outlines. The source checker flags direct brand or primary overrides on selected and checked outlines.

## 0.8.0

### Minor Changes

- 87851e4: Move menus, comboboxes, popovers, hover cards, tooltips, sheets and alert dialogs to UI SDK interactions while keeping Parks styling and named controls. Command keeps cmdk ranking and force-mounted items.

  Menu and Alert Dialog content portal automatically; use `container` instead of the standalone portal parts. Use `onSelect` instead of `onClick` for menu actions so they also run on keyboard selection, and use `closeOnSelect` instead of `closeOnClick` to override dismissal. Combobox list children use the SDK's list state instead of the old Collection part, and chips take an explicit `value`. The chip list anchors automatically. Move popover hover timing to the root and pass an anchor element rather than a ref. Remove `TooltipProvider` and set any custom timing on `Tooltip`.

- 87851e4: Move Avatar and Progress to UI SDK. Progress uses SDK formatting for its visible and accessible values and shows an indeterminate state. Replace custom `showValue` nodes and Base UI formatting props with `format`, `getValueLabel`, or a `ProgressValue` part.

  Use `tone` rather than `variant` on Alert, and opt into a live-region role when an announcement is needed. Skeleton, Spinner and unlabeled HaloSignal are decorative; give a standalone Spinner a `label` or name its owning status or action.

- 87851e4: Use Parks Pagination in Data Table, including direct page selection, and expose the primary sort direction on the table header. TanStack remains the owner of sorting, filtering, visibility, selection and pagination state.
- 87851e4: Move Select and Dialog to UI SDK while keeping Parks styling. Select now uses SDK value and change details; use `SelectGroupLabel` for option group headings and let `SelectContent` render scroll controls. Dialog uses SDK dismissal and focus options, and `DialogContent` manages its own backdrop and mounting.
- 87851e4: Keep Card and Item as noninteractive frames. Move a frame's main link or button to CardTarget or ItemTarget and keep other controls independent. Compose native list elements and heading levels with render. A dismissible Badge is noninteractive outside its named remove button.
- 87851e4: Use UI SDK for disclosure, tabs, pagination, scroll areas, and separators while keeping native navigation links. Wrap each accordion trigger in an `AccordionHeader`, set tab activation on the Tabs root, and use the one-based pagination state and optional `getHref` in place of per-link `href` and `isActive`.
- 87851e4: Use UI SDK for Input, Textarea, Switch, Toggle, ToggleGroup, and InputOTP. Use string text values, SDK change callbacks, and one InputGroupInput or InputGroupTextarea as the addon focus target. For InputOTP, move root styles from `containerClassName` to `className`.
- 87851e4: Use controlled selections in stacked and tray questionnaires, render freeform answers through the shared Input, and allow saving a blank final optional item without bypassing required-answer validation. In the registry, use `questionnaire` and `questionnaire-queue` instead of `ask` and `ask-queue`.
- 87851e4: Use UI SDK for Button, Field, Checkbox, and RadioGroup while keeping Parks styling. Use `checked="indeterminate"` for mixed checkboxes and `Field invalid` for app-owned validation. When rendering Button as a link, pass the anchor with `render` and omit `nativeButton`.
- 87851e4: Use UI SDK for the Toast queue and Attachment preview trigger. Mount one `Toaster` and use `toast(message, options)`, a shortcut such as `toast.success(message)`, or `toast.promise`. Replace Base UI's `actionProps` with `action: { label, onAction }` and its provider, portal and viewport with `ToastRegion` for custom composition. Use `createToaster()` with `toaster` for a scoped queue.

### Patch Changes

- 87851e4: Expose Code Ref state to assistive technology without changing its visible label.
- 87851e4: Keep focus on a breadcrumb when it moves out of the overflow menu, and preserve native new-tab keyboard shortcuts for links in dropdown menus.
- 87851e4: Declare the UI SDK cascade layer before Tailwind in the public Parks stylesheet. Apps still use the same stylesheet and component imports.
- 87851e4: Keep Trace disclosure state during step updates and expose one accessible status per step.

## 0.7.2

### Patch Changes

- d84fa61: Add start and between alignment options to CardFooter.
- f87256f: Allow outline buttons inside a ButtonGroup in the lone-outline-button source rule.
- 5831fb0: Align the Select popup edge with its trigger while keeping the selected label in place.

## 0.7.1

### Patch Changes

- 6159701: Fix `Separator`, the `ButtonGroup` separator, vertical `ToggleGroup` and `ScrollArea` scrollbars, which never matched Base UI's `data-orientation` attribute: horizontal separators drew with no height. `CardContent` now insets fields, choice cards, progress bars, textareas, selects and input groups to the card title's column, as it already did for inputs, and `Item size="xs"` rows placed straight in a card line up with the title.

  `ItemDescription` in an `Item size="xs"` row shrinks to the small size only when the row also has a title, so a label-and-value row keeps its label at body size.

## 0.7.0

### Minor Changes

- ad3546c: Labels end by one rule everywhere. Buttons, toggles, segments and badges now share `labelEnds` (from `#lib/size`): a label ends at `max((h − 1cap) / 2 + curve, --label-end-floor × 1cap)` from the edge. `curve` gives a label alone on a pill part of the round end back, `--label-end-curve × (1 − π/4) × h/2`; it is 0 on rectangles and when a glyph, dot or remove button sits at the end. Text on short controls, such as a 20px badge, gets more room at the ends, and text-only pill buttons get a little more. Badge drops its own corner-cut padding, and the unused `--corner-cut` theme variable is removed. Tune with `--label-end-floor` (default 1.1) and `--label-end-curve` (default 0.5). Count badges keep their fixed padding.

## 0.6.0

### Minor Changes

- 8d175f0: Card corner pieces now seat themselves concentrically. `CardLead`, `CardAction` and `CardFooter` place each child at `R − r` from both edges, where `r` is the child's own radius, published as `--corner-r` by Button, Badge, Avatar and Mark. Footer buttons keep their own size instead of being forced to one height, and the new `corner-seat` utility lets other containers do the same.

## 0.5.2

### Patch Changes

- b1044d8: `CardLead` sits at the card's even padding, as far from the top as from the side, so a Mark or Avatar in it is concentric with the card's corner. It had taken the text inset meant for titles. A new `inset-on-corner-slot` source rule flags a text inset on any lead or action slot.

## 0.5.1

### Patch Changes

- c86c3fc: Table row headers (`TableHead` in a body row) now follow their row: the last row drops its bottom border, and hover and selection fill them like data cells, and header rows keep their dividers on hover. Combobox gives its icon-only buttons accessible names: the open button is "Show options" (`triggerLabel` on `ComboboxInput`), the clear button is "Clear" (`clearLabel` on `ComboboxInput`), and each chip's remove button is "Remove" plus the chip's text (`removeLabel` on `ComboboxChip`).

## 0.5.0

### Minor Changes

- 4ec28ee: Glyphs: optical centering for Solar icons. Linear and bold glyphs that look off centre in their box (play and skip, chevrons and carets, arrows, and others) now shift slightly toward their optical centre, so they read as centred in square buttons and beside labels. The shifts come from a generated `glyphs.css` that `globals.css` imports, scale with the glyph, and leave diagonals alone. Tune a family with `--optical-media`, `--optical-caret`, `--optical-chevron` (3 by default), `--optical-arrow` and `--optical-other`, or set `--optical: 0` on an element to place the glyphs inside it by their box.

### Patch Changes

- 4ec28ee: Smooth corners: a parent whose classes only round its children (such as Item's `*:data-[slot=badge]:rounded-full`) keeps its smoothed corners instead of turning round. Full pills and dots still render as true capsules and circles, including `rounded-full` behind a state variant and on `::before` or `::after`.

## 0.4.0

### Minor Changes

- 2a297d0: Controls: a 4px size ladder with a new `xl`, defined once. Sizes are 24, 28, 32, 36 and 40px (`xs` to `xl`), and the Outfitter theme's control height drops from 34 to 32px, so default buttons, inputs and selects are 2px shorter. Each step now sets the height, glyph box and label size in one place (the `control-*` utilities, `--size-h`, `--size-glyph`, `--size-text`), and Button, Toggle, Input, Select and the segmented control read them. Button glyph boxes are 14, 16, 16, 16 and 20px, and the `lg` label goes back to 14px. Select chevrons and segment glyphs follow the same table, and segments use the button's end spacing. `icon-xl` is the new square size. `--control-density` replaces `--button-density`, which still works. `--icon-size` no longer sets a button's glyph; set `--size-glyph` instead.

### Patch Changes

- 2a297d0: Buttons: tighten label and glyph spacing. A label's end space is now the air around its capitals, without the extra corner-cut allowance that read too loose, and the gap between a glyph and its label is 0.6 of the glyph's inset. Badges are unchanged.

## 0.3.0

### Minor Changes

- ed5a5cc: Space buttons and badges by one optical model. A label's end space now matches the air above and below its capitals plus the area the rounded end cuts away, so pills and rectangles read the same. Button glyphs are 16/16/20/24px at the four heights with a gap equal to their inset, and `lg` labels are 16px. Buttons take `density="compact"` (or `--button-density` on a container) for dense rows. Badge heights move to the 4px grid: `sm` now draws at 20px (was 18px). Badge dot gaps are 4/6/8px, icon gaps match their inset, and leading marks sit 1px closer to the edge. Badges take `onDismiss` (and `dismissLabel`) for a trailing remove button. The theme adds a `--corner-cut` token that follows `--corner-smoothing`. Rectangular badges now draw the theme's smoothed corners; a card-action class had been forcing them round.

## 0.2.0

### Minor Changes

- 7697bb9: Add a Parks Oxlint plugin for checking component styling, native controls and accessible names on icon buttons in consumer apps.
- 801a929: Add QuestionnaireForm and QuestionnaireStep to the Questionnaire family, and support grouped list choices. Add component variants for a dismiss backdrop, a floating frame, an overlaid status dot and a high-emphasis item description. The registry keeps the existing Ask entry points for compatibility.
- af09c6e: Draw icons as strokes. Components now use Solar's `linear` glyphs in place of `outline`, and the new `--icon-stroke` seed sets their weight on the 24-unit grid. At the default 2 the stroke is 1px on a 12px icon, about 1.33px at 16px and 2px at 24px. Close, check and other glyphs whose `bold` form is only a line drawing now use the `linear` glyph too, so they carry the same stroke.

### Patch Changes

- af09c6e: Tighten rectangular buttons and even out badge spacing. A rectangular button's text padding and corner no longer grow with the corner smoothing, which had been applied twice, so the button hugs its label. A dot on a rectangular badge now sits as far from the edge as from its label, and badge labels are lifted slightly so mostly lowercase text reads as vertically centred. Button and Badge now wrap their text so the vertical trim applies to it: bare text was never trimmed and sat about a pixel high.

## 0.1.1

### Patch Changes

- be92359: Normalize the parks bin path so npm no longer warns at publish.

## 0.1.0

### Minor Changes

- 41a6464: First release of Parks as `@outfitter/parks`: tokens and theme CSS (`styles.css` with Outfitter's default theme, or `globals.css` without one), React components on Base UI, theme presets in `lib/theme`, and a compiled `dist` with declarations for apps outside this repo.
- 1a313ab: Add `HaloSignal`, the loading signal for work in progress, and `Stat`, a stat tile, generalized from the showcase.
- bf0829d: Add the `parks` command: `parks check` applies the Parks source rules to an app's files, and `parks contrast` scores every text role on its surface in light and dark (needs `playwright-core` with Chromium).

### Patch Changes

- bf0829d: Darken the brand fill slightly (15% toward its 600 step) and the light-mode success fill (15% toward emerald-700) so labels on solid brand and success controls reach 3:1.
