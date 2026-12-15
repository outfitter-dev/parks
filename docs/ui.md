# Parks UI

Parks uses Tailwind CSS v4 and UI SDK for shared interactions, with Parks styling and composition. Tokens, styles and components live in `packages/parks`; the showcase under `apps/showcase` demonstrates them.

## Where code goes

- `packages/parks` holds anything another Outfitter app could use: the theme in `src/styles/globals.css`, primitives in `src/components`, and helpers such as `cn` in `src/lib`. It imports only its own files and the packages its `package.json` declares, and it never names a product that uses it. `test/ui-boundary.test.ts` enforces both.
- An app that uses Parks keeps its product-specific pieces (pages, data wiring, composites only it needs) in its own repo.

Import shared pieces by their package path, for example `import { Button } from "@outfitter/parks/components/button"`.

## Control typography

Use the shared component’s typography for control labels. Tabs that switch between code examples use the same UI typeface and size as other tabs. Within a code example, use the code typography for the command or output. When migrating a bespoke control to a shared component, check which local styles still serve a purpose before carrying them over.

## Adding a shadcn component

Add components through the repo script, which runs the shadcn CLI against `packages/parks` and then swaps every icon for Solar:

```sh
bun run ui:add <component> [<component>...]
```

The CLI has no Solar support. Because `components.json` sets `iconLibrary` to `solar`, it leaves each icon as an `<IconPlaceholder lucide="…" …/>`. The script replaces each placeholder with the Solar icon that `packages/parks/icons.json` maps that Lucide name to, adds the per-icon import, and removes the placeholder import. If a name has no mapping it stops and lists it: add the name to `icons.json` and run `bun run ui:add --fix-only`.

The script also repairs generated `from "cn"` imports to use `#lib/utils` and drops the unrelated npm package `cn`. Both `components.json` files still select `base-nova` for unqualified component names. They also retain Solar, Tailwind CSS paths and Parks aliases. Use an explicit UI SDK Nova recipe URL when generating SDK parts; a bare component name is not an SDK migration.

For a UI SDK migration, generate the upstream recipe in an isolated worktree. For example:

```sh
bun run ui:add https://ui.shadcn.com/r/styles/ui-sdk-nova/select.json --yes --overwrite
bun install
```

Use the recipe for its interaction parts, not its styling defaults. Keep Parks’ visual recipes and Solar icons. Keep `@ui-sdk/core` and `@ui-sdk/react` on the same tested version in Parks: the Nova recipe imports the SDK but may not declare it. The public Parks stylesheet declares the SDK layer before Tailwind; apps do not import an extra stylesheet or register an agent bridge to use ordinary controls.

### Element composition

Badge and Mark can render another element while keeping their styles and state attributes. Card and Item keep semantic frames, lists and explicit link or button targets. Empty and Section Header let callers choose the right title element. Button Group Text lets callers render a label or link with the same joined styling. These modules compose props, refs, `data-*` state attributes and element overrides through `packages/parks/src/lib/render.ts` (`renderComponent` and `mergeProps`, built on `@ui-sdk/react/primitive`). Event handlers chain render target first and wrapper second even when a router link calls `preventDefault()`, keeping wrapper click handlers working without depending on `@base-ui/react`. Static parts use native elements.

### Shared controls

- Use `Field` with `FieldLabel`, `FieldDescription` and `FieldError` to describe one control. SDK-backed controls, including Input, Textarea, Switch and InputOTP, join their nearest Field. Use `FieldControl` for an unstyled native control. Standalone `Label` remains a native label; connect existing controls with `htmlFor`. Set `invalid` on Field for application validation. When an error replaces helper guidance, render the error in place of the description so the control announces the current message once.
- Input and Textarea keep their native elements. Use string values and `onValueChange(value, details)` for controlled text. Parks keeps its Input Group layout and uses one explicit `InputGroupInput` or `InputGroupTextarea` focus target instead of searching for the first input in the group. Clicking passive addon content focuses that target; nested actions keep their own focus.
- Switch submits its named value when checked. Use `checked` and `onCheckedChange(checked, details)` for controlled switches. InputOTP uses one named text input with `autocomplete="one-time-code"`; keep the value a string to preserve leading zeroes, and style the root with `className`.
- Use `Button` for ordinary actions and pass an explicit `type` for submit and reset. Render an anchor with `render={<a href="…" />}` for navigation. Button actions can read `details.source` from the second `onClick` argument.
- Use `Checkbox` with `checked` or `defaultChecked`, including `"indeterminate"`. Use `RadioGroup` with string values and `null` for no selection. Both use native form names and values; their change details distinguish user interaction from reset. Keep controlled state and persistence in the app.
- For radio cards that wrap a `Field` in a `FieldLabel`, keep `htmlFor` for click and focus behavior and set the radio’s `aria-labelledby` to the card title’s ID. Let `FieldDescription` supply the description, not the name.

Re-adding a component that already exists overwrites the file. Badge, Button, Alert and DropdownMenuItem carry the Parks tone model (below), so diff a re-added copy against git and keep the `tone` handling.

## Tone and emphasis

Colour and emphasis are separate props. `tone` is the colour role: `neutral`, `info`, `success`, `warning`, `destructive`, `brand` or `merged` (`packages/parks/src/lib/tone.ts`). `variant` is emphasis only: Badge takes `tint` (default), `solid`, `outline`, `plain`; Button takes `solid` (default), `tint`, `secondary`, `outline`, `ghost`, `link`. Any tone works with any emphasis variant. A full-surface dismiss target uses `Button variant="backdrop"`; the caller places it over the region it dismisses and supplies the accessible action name. Never leave an `outline` button on its own: a lone secondary action is `secondary` (grey); outline pairs with a solid button. Joined controls such as quantity steppers may use outline buttons inside a `ButtonGroup`.

A component sets `data-tone` and its classes read the `--tone-*` roles from `globals.css` (`bg-tone-fill`, `text-tone-foreground`, `ring-tone-border`, `bg-tone-mark` and so on), so there is no compound class per tone and variant. Use the same utilities to give a custom element a tone: set `data-tone` on it.

Solid buttons in either mode use the theme’s light foreground at 95% alpha. Screen blends each label and current-colour icon with the isolated button fill. The fill adjusts OKLCH lightness while keeping the original chroma and hue before gamut mapping. CSS caps lightness and corrects for sRGB luminance, so the result can differ slightly from the inspector’s first passing 1% step. Hover darkens the adjusted fill. The other emphasis variants and solid badges keep their tone roles.

On a solid Button, override `--button-solid`, `--button-solid-ink` or `--button-solid-hover` for an intentional exception. For plain ink also set `*:mix-blend-normal` on the Button. Use `--brand-hover-seed` for an explicit brand hover or `--primary-button-hover-seed` for the neutral primary. Check custom combinations on the rendered button at rest and on hover. Direct callers of `buttonVariants` should set `data-tone` and wrap text in a span so the label blends like Button’s own trimmed text. Bare text without a child element falls back to opaque light ink.

shadcn's values and the older tone-as-variant values still work as aliases on Button and Badge: Button `default` is `solid`, `destructive` is a destructive `solid`; Badge `success`, `warning`, `info`, `destructive` and `neutral` are that tone as a `tint`. Alert uses `tone` only. Map domain states to a `Tone` in one table (see `agentModeTones` in the workbench kit), not to class strings.

## Rows

Build any row of label, meta and trailing action with `Item` (`packages/parks/src/components/item.tsx`, from shadcn's Item). Slots: `ItemMedia` (icon, dot or mark), `ItemContent` with `ItemTitle` and `ItemDescription`, `ItemMeta` (muted, tabular, never wraps), and `ItemActions` (badges and buttons). `ItemHeader` and `ItemFooter` span the full width when a row needs a second line.

`Item` takes `variant` (`default`, `outline`, `muted`), `size` (`default`, `sm`, `xs`; `xs` is one control high) and `selected`. Wrap rows in `ItemGroup`: `open` spaces them apart, `list` divides them with rules, and `bounded` also puts them in one rounded panel. For a real list, use `ItemGroup render={<ul />}` (or `<ol />`) and `Item render={<li />}`. Inside a widget, use that widget's own item and selection semantics.

Use `ItemTarget` inside the row for its main action. It is a native button by default; pass `render={<a href="…" />}` for navigation. Keep other controls in sibling slots such as `ItemActions`, never inside the target. Use `stretch` only for a row with one action and no text the user needs to select. `selected` only affects the visual state. The caller supplies `aria-pressed` for a toggle or `aria-current` for the current destination when applicable.

An unread queue entry uses `ItemDescription emphasis="strong"` when its question needs the primary text colour. An icon with a notification dot uses `StatusDot variant="overlay"` to keep the dot distinct from the glyph underneath.

Disclosure rows that open in place, such as a `TraceStep` with output, stay on Collapsible.

Menu, select and nav rows share one recipe in `packages/parks/src/lib/row.ts`, so weight, padding, icon size and the highlighted state match. Use `NavItem` for a nav link (`current` sets `aria-current="page"` and the same fill as a selected Item; `size="sm"` for dense lists). Menu items, labels and sub-menu triggers take `indent` to line up past an icon column; shadcn's `inset` still works as an alias, but it is not the `--inset` text padding.

For actions in Breadcrumb overflow and Data Table, use the same `DropdownMenu` parts. Use `onSelect` for action items so keyboard and pointer selection both run the action, or `render` to give a navigation item its own link. Items close the menu by default; checkbox and radio items keep it open unless they set `closeOnSelect`. Combobox shares the row recipe, but keeps focus in the input; its chip list anchors to `ComboboxChips` and each chip gets the selected item's `value`. Chips share Badge styling and use Combobox for focus and removal.

## Cards and headers

Selected cards and choices share the `selection` colour role, which resolves to primary. Use `ring-selection` or `border-selection` for a selected or checked outline. Keyboard focus keeps its own role.

Keyboard focus has three shapes, each a utility in `globals.css` that goes under the variant that owns the focus. `focus-visible:focus-ring` is for a bordered control: the border takes the ring colour and a 3px halo surrounds it. `focus-visible:focus-ring-sm` is a 2px halo for a row or small button inside a surface. `focus-visible:focus-outline` is a 2px offset outline for text, such as a link or a title that is a target, and anything focusable that draws no indicator of its own gets it by default. When a wrapper shows the focus of a control inside it, name that control (`has-[input:focus-visible]:focus-ring`) so a button in the same wrapper does not light both. `aria-invalid:invalid-ring` marks an invalid control and strengthens its halo while it has focus. `bun run check:focus` focuses every element on the built showcase and fails on one that shows no indicator, two indicators, or a width outside these shapes.

A checked control takes its colours from the same `selection` role as a selected outline: `choice-box` draws the box of a Checkbox, Radio or Questionnaire choice, and `choice-on` gives it `border-selection`, `bg-selection` and `text-selection-foreground`. A selected or pressed row, Item, Toggle or table row uses `bg-fill`. The `selection-colour` rule reports a primary fill under a checked state, and `selected-fill` reports a selected fill outside the shared set.

Three more pieces are shared so they cannot drift. `field-box` is the border, background and radius of every text field, Select trigger and Input Group. `listPopup`, `popupEnter` and `popupZoom` in `lib/overlay-frame.ts` are the surface and entrance of Menu, Select, Combobox and Tooltip popups, beside `floatingPanel` for Popover and Hover Card (`SelectList` adds `--spacing` plus its 1px inset ring evenly on all four sides to match Menu and Combobox's `p-1` inside an outer ring). `CloseButton` is the shared small ghost close and clear control behind `DialogCloseButton` (placed in Dialog and Sheet corners via `corner-seat`), icon-only `ToastClose`, and `ComboboxClear`; `Badge` dismiss (`badgeDismiss`, also shared with `ComboboxChipRemove`) stays separate because its glyph box and hit area scale from `--badge-h` inside the pill rather than the control ladder. `bun run check:assemblies` reads every class string in the package and showcase, failing when two files share ten or more classes outside a shared helper or when a demo uses a raw `<button>`, `<input>` or `<a>` where a Parks primitive exists; deliberate repeats and demo exceptions are listed in the script with their reason.

Group text buttons at the end of a card footer. Add `className="border-t"` for a separated footer with equal space above and below the actions. For supporting text or an icon-only control at the start, put `className="me-auto"` on that first child. The legacy `align` prop is deprecated and ignored: footers render with their actions grouped at the end, and `className="justify-between"` or `className="justify-start"` on the footer gives another layout. A full-width action can use `className="w-full"` on the button.

Every card-like box is a `Card`. `variant` sets the look: `raised` (the default), `outline` (an edge, no shadow, for dense cards in a list), `filled` (a panel fill, for stat tiles) and `tray` (a muted well that holds other cards, which take its concentric radius). `size` is `sm`, `default` or `lg`, and the radius follows the padding. `selected` is visual only: it draws a primary-color ring. A card with no header, content or footer pads evenly, so a bare card needs no padding classes. Card content keeps the title's text column: `CardContent` aligns bare text, direct prose blocks (`p`, headings, `blockquote`, `pre`, `dl`), badge tag rows, fields, choice cards, progress bars and bare inputs, textareas, selects and input groups so their edge sits under the title, and an `Item size="xs"` row placed straight in the card lines up with it too, while full-bleed content such as images, tables and lists stays at `--corner-gap`. Custom rows and panels can still opt in with `px-text` or `ps-text`.

Keep the frame noninteractive. Place a `CardTarget` (a native button by default, or a link with `render`) in the title and keep independent controls in `CardAction`, `CardFooter` or the content. As with `ItemTarget`, `stretch` is only for cards with a single action and no selectable text. Disable a button on the target itself; display text instead of rendering a destination that cannot be followed.

Use `PopoverContent variant="frame"` for a floating panel that shares the surrounding shell’s typography, corners and shadow. The shell owns the anchor, dimensions and positioning.

Hover timing belongs on `Popover`; pass the anchor element to `PopoverContent` when positioning against something other than the trigger. Popup parts portal themselves; set `container` when the portal needs a different host (for example, inside an external modal overlay such as a Base UI Dialog that marks `document.body` siblings inert). Parks overlays stop `Escape` propagation once handled so dismissing a nested overlay leaves an outer overlay open. Give an icon-only tooltip trigger its own accessible name.

`AlertDialog` uses the Dialog frame and initially focuses `AlertDialogCancel`. The application owns the consequential action and decides when it closes. `Sheet` uses SDK Dialog so its edge stays on `SheetContent`; it supports touch controls and outside taps, not swipe dismissal. `Command` keeps cmdk for its ranking and force-mounted items and uses the SDK-backed Dialog frame when opened as a palette.

Card, Dialog, Popover and Alert headers share one grid (`packages/parks/src/lib/header.ts`): lead, title, description, meta, then actions. Meta and actions take their own columns, so an Alert with both a time and an action does not overlap. `CardLead` takes an icon, Mark or Avatar; `CardMeta` a time or count; `CardAction` any number of buttons. The lead and actions are boxes in the frame's corners, so they sit at its even padding with no text inset: a lead as far from the top as from the side, and its corner concentric with the card's. The title and description add `--inset`, and Card meta adds it when it is the last slot. On a narrow Card header with both meta and actions, those slots move below the description. The `inset-on-corner-slot` source rule keeps it that way. Titles are `font-semibold` on frames (Card, Dialog) and `font-medium` on rows and popovers (Item, Popover, Alert). `GroupLabel` is the one overline style for a group of rows; menu and select labels use the same style.

A section or detail header on the page, outside a frame, is a `SectionHeader` (`packages/parks/src/components/section-header.tsx`) on the same grid: `SectionHeaderTitle` (an `h2` by default, `render` for another level), `SectionHeaderDescription`, `SectionHeaderMeta` and `SectionHeaderAction`. `size="default"` is a section heading in `font-medium`; `size="lg"` titles a detail view in `text-lg font-semibold`. Badges that qualify the title go inside `SectionHeaderTitle`, after the text.

Choose heading levels by document outline, not size. `SectionHeaderTitle` defaults to `h2`. `CardTitle` and `EmptyTitle` default to `div` because a caption or status does not always start a section. Pass a heading, such as `render={<h3 />}`, when one of these titles starts a subsection. Keep an empty state's actions in `EmptyContent` as normal buttons or links. `GroupLabel` is styled text; give it an `id` and connect the group with `aria-labelledby` if there is no owning widget with its own label part. For a quiet uppercase tracked category kicker above a title or column labels in a dense spec block, use the `text-ui-label` utility with plain words—never decorative numbered or slash-prefixed eyebrows.

## Corners

A piece in a frame's corner (a lead, an action, a badge, a footer button) is concentric with that corner: it sits as far from the side as from the top or bottom, and that distance plus its own radius equals the frame's radius. For a pill or circle the radius is half its height, so its inset is `R − h/2`. Smooth (`superellipse`) corners are compared at their authored radius, before `--corner-scale`.

The container does the placing, not the piece. Every occupant publishes its own radius as `--corner-r` (Button uses `--button-r`, a pill Badge half its height, Avatar and Mark their round or rect radius). A corner slot (`CardLead`, `CardAction`, `CardFooter`) applies the `corner-seat` utility to its children, which computes `--seat: R − --corner-r` on each child and the margin that puts it there. A 32px pill button in a footer therefore sits 4px further in than a 40px one, and nothing is hand-tuned. A new occupant only needs to set `--corner-r`; a new corner region only needs `*:corner-seat` and the margins that use `--seat`.

`bun run check:corners` checks this on the built showcase (`bun run --cwd apps/showcase build` first). It measures every Card, Popover, Dialog, Alert dialog, Sheet, Item and `.panel` corner, opens overlays through their triggers, and fails in CI (`--strict`) on any piece that is uneven, rounder than its corner, or more than 1px off concentric.

## Sizes, toggles and segmented controls

Controls share one size scale, `xs`, `sm`, `default`, `lg` and `xl` (`packages/parks/src/lib/size.ts`): 24, 28, `--control-h` (a theme-chosen step on the ladder: `--control-h-sm` 28px, `--control-h-default` 32px in the Outfitter theme, or `--control-h-lg` 36px), 36 and 40px. The table is defined once, as the `control-*` utilities in `globals.css`: each step sets the height (`--size-h`), glyph box (`--size-glyph`) and label size (`--size-text`). Button, Toggle, Input, Select, Avatar and the segmented control read those variables, so same-size controls and avatars line up in a row and share glyph and label sizes. Buttons and segments space their ends with one shared rule (`controlPadding` in `lib/size.ts`, below); a segment applies it to its own height inside the track. Field controls (Input, Select, Combobox) keep a fixed 10px text start so their text lines up with field labels (`ps-field`); a Select's chevron takes the glyph inset at its end. Badge and Item use the same names for their own steps. Icon-only is a size where a component takes one: `icon`, `icon-xs`, `icon-sm`, `icon-lg`, `icon-xl`.

### Optical spacing

Buttons and badges space their contents by one model, so every size, both shapes and any theme stay in proportion. The guide with the derivation is the Linear document "Guide: Optical spacing for pills, buttons and badges"; `bun run check:spacing` measures rendered specimens against it in CI.

- **Text end space.** A label ends at `max((h − 1cap) / 2 + curve, f · 1cap)` from the outer edge, with `f = --label-end-floor` (1.1). The first term is the air above and below its capitals; the floor keeps text that fills most of a short control (a 12px label on a 20px badge) from crowding the ends. `curve` is `c · (1 − π/4) · h/2` with `c = --label-end-curve` (0.5), and applies only to a label alone on a pill (no glyph, dot or remove button), which reads tight against the round end otherwise; everywhere else it is 0. The rule is the same for buttons, toggles, segments and badges. `labelEnds` in `lib/size.ts` is the one place it is written; set `--end-h` to the height the ends sit in. Rectangular badges use 75% of the shared end space. A count uses `px-1` and stays centred in a box at least as wide as it is tall. The floor was fitted by eye to the hand-tuned button sizes and the 20px pill badge, and `bun run check:spacing` repeats one run with both tokens moved.
- **Glyphs.** A leading or trailing glyph sits as far in from the end as from the top and bottom, `(h − g) / 2`. On a button its gap to the label is 0.6 of that inset, so glyph and label read as one unit. Button glyph boxes are 14, 16, 16, 16 and 20px from `xs` to `xl`, and labels are 12px at `xs`, 13px at `sm` and 14px above, as in shadcn.
- **Compact density.** `density="compact"`, or `--control-density` on a container (`--button-density` still works), scales the label's end space to 0.6 for dense rows. Glyph insets do not change.
- **Badges.** Heights are 16, 20, 20 and 24px (`sm` keeps its name to match the control scale but draws at 20). A dot's gap is 4, 6 or 8px; an icon's gap is its inset; a dot on a rectangle sits as far from the edge as from its label. `onDismiss` adds a remove button whose glyph box is inset like a mark.

The showcase page "Spacing: before and after" renders the old values beside these.

`Toggle` is a Button that stays pressed. It takes Button's sizes, `shape` and the `ghost` (default), `outline` and `secondary` emphasis, and adds one pressed look: the `fill` background and full-strength text.

There is one segmented appearance (`packages/parks/src/lib/segment.ts`): a muted track whose selected segment is raised. `ToggleGroup` draws it by default, and Tabs' default `TabsList` draws the same thing. Use Tabs when each choice shows its own panel; use `ToggleGroup` to switch a filter or a view with no panel. It uses the stable SDK ToggleGroup for single and multiple selection, so arrow keys move focus without changing the filter until a toggle is pressed. This differs from the experimental SDK Segmented Control, whose radio-style arrows also select. Pass `deselectable={false}` when one filter should remain pressed, or `multiple` for independent choices. `ToggleGroup variant="ghost" | "outline" | "secondary"` is a row of separate, spaced Toggles for a toolbar.

Tabs take string values. Set `activation="automatic"` when moving focus with the arrow keys should also change panels; the default is manual activation with Enter or Space. Give a tab list an accessible name when the screen has more than one.

## Empty states, progress and chips

A Badge or Mark does not announce status changes. Keep decorative marks inside the owning action and hide them from assistive technology when the action already has a name. To remove a label, use `Badge onDismiss` in a noninteractive wrapper, separate from any row target. Its native button is named “Remove” plus the badge text by default; pass `dismissLabel` for rich or ambiguous labels. The caller updates the data, restores focus when the badge disappears, and supplies a live region only when an announcement is needed.

`Empty` is shadcn's empty state: `EmptyHeader` (with `EmptyMedia`, `EmptyTitle`, `EmptyDescription`) and `EmptyContent` for actions. Put a `Mark` in `EmptyMedia`, with a `bold-duotone` icon. `EmptyHeader` is also the centred header of the sign-in and device cards; `EmptyTitle` takes `render={<h2 />}` when it titles a card.

`Progress` uses UI SDK for value and range semantics. Name it with `ProgressLabel` or `aria-label`. Omit `value` or pass `null` when progress is unknown; the indicator is still under reduced motion. Use `segments` for counted steps (`true` for one per step in the range, or a number) and `tone` for the fill. `showValue` displays the formatted value beside the bar: a percentage, or `done/max` for counted steps. Use the SDK's `format` and `getValueLabel` for other units or spoken text.

`Alert` is quiet by default, regardless of tone. When dynamically changing feedback must be announced, opt into `role="status"` for routine updates or `role="alert"` for urgent interruption.

`Skeleton` and `Spinner` are decorative by default and stop animating under reduced motion. Set `aria-busy` on a region that is loading, and name the owning action or status in text. If a spinner is the only status, give it a `label`. A `StatusDot` or `HaloSignal` inside an already named row or badge should not have its own label. Reserve `live` pulsing on `Badge` and `StatusDot` for genuinely active, in-flight work rather than settled states such as `Synced` or `Verified`.

`Avatar` uses UI SDK to swap the native image and fallback. Give both states the same accessible name, or hide both when adjacent text already names the person.

A chip is a `Badge`: `size` (`xs`, `sm`, `default`, `lg`) and `mono` for code, paths and identifiers, with `icon` for a file type or graph glyph. File chips in the composer and nodes in the Trails graph use `variant="outline" size="lg" mono`.

## Forms, overlays and lists

These come from shadcn as is, tuned to the tokens above. The workbench shows each one under Components: Forms, Overlays and toasts, Disclosure, and Groups and pages.

- **Forms.** `Field` wraps a label, control, description and `FieldError`. Over a text control (Input, Textarea, InputGroup, Select, Combobox chips) the label and hint start at `ps-field`, where the control's text starts. Only `FieldError` turns red; the label and input text stay neutral. A radio choice with a description is a choice card, and the checked card uses the shared selection outline. `InputGroup`, `InputOTP` and `Combobox` draw at `--control-h` on the `field` fill.
- **Select and Dialog.** Parks styles these UI SDK controls. Name a Select with `FieldLabel` inside a `Field`, or with `SelectLabel` or `aria-label` when standalone. Use `SelectGroupLabel` for headings inside the list. For object options use `itemToValue` to submit a stable ID; handle changes in the app using the SDK's `reason` and `source`. `SelectContent` owns the scroll affordances and aligns the selected row on pointer and keyboard when there is room. `DialogContent` owns the backdrop and mounting; nest a second `Dialog` in the first one's content so dismissal and focus return follow the interaction order.
- **Overlays.** `AlertDialog` confirms what can't be undone; its Cancel is a secondary button and it has no close button. `Sheet` slides in from an edge for the small-screen nav overlay or a detail panel. `HoverCard` previews an agent, person or PR.
- **Palette and toasts.** `Command` (cmdk) is the command palette and quick switcher; `CommandDialog` opens it in a dialog. Mount `Toaster` once and call the UI SDK-backed `toast(message, options)` or `toast.promise(p, { loading, success, error })`. Specify an action as `{ label, onAction }` and use `createToaster()` with the `toaster` prop to scope a queue. Errors announce assertively, and routine toasts announce politely. F6 visits the newest toast; Escape dismisses the focused toast. Like Alert, only the glyph takes the tone. cmdk brings in a few Radix packages as its own dependencies; nothing else in `packages/parks` uses Radix.
- **Rows in popups.** Combobox and Command rows use `popupRow` from `lib/row.ts`, the same shape as menu rows, with their own state classes: `comboboxRowState` keys on `data-highlighted`, and `commandRowState` on `data-[selected=true]`, because cmdk always sets `data-selected`.
- **Disclosure.** Use `Collapsible` with `open` or `defaultOpen`; `onOpenChange(open, details)` supplies the SDK change reason and source. Put each accordion trigger inside an `AccordionHeader` (an `h3` by default; use `render={<h2 />}` or the heading level the page needs). Accordion takes an array of string values and opens one item at a time unless `multiple` is set. Style trigger indicators from `aria-expanded`.
- **Navigation and groups.** Use real anchors for Breadcrumb and Nav Item; pass a router link through `render` if needed. `ButtonGroup` joins buttons without adding a new keyboard interaction. Pagination takes a one-based `page` or `defaultPage` and `pageCount`; number each `PaginationLink` with its `page` prop. For URL paging, use `getHref(page)` and read the current page from the route. Without `getHref`, Pagination renders buttons and `onPageChange(page, details)` updates in-memory state. A table that stores a zero-based page index converts at that boundary. The current page has `aria-current="page"` and secondary styling.
- **Layout.** Scroll Area uses a native scrolling viewport with SDK scrollbars. Resizable retains `react-resizable-panels` for its nested splits and preserve-pixel-size group resize behavior; SDK Resizable provides size constraints and layout persistence but not the existing per-panel resize behavior.

- **Menus.** `DropdownMenu` covers plain items, checkbox items, radio groups and sub-menus (`DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent`).

The React exports keep their Parks names; SDK parts use SDK slot names (for example, `tabs-tab` and `pagination-list`). Prefer ARIA state to those slot names for interaction styling. After building the showcase, run `bun scripts/check-navigation.ts` for disclosure, tabs, paging, shell and layout checks; pass a preview URL to check a hosted build.

## Data, content and layout

`InlineCode` renders `code`; `Kbd` renders `kbd`, and `KbdGroup` groups the keys of one chord. These only display a shortcut: the owning action registers it and exposes any applicable `aria-keyshortcuts`. `Prose` styles caller-rendered HTML and preserves its headings, links and other semantics; parsing, sanitization, streaming and announcements belong to the caller.

- **Data table.** `#components/data-table` renders TanStack Table v9 state through Parks `Table`, `Input`, `DropdownMenu`, `Checkbox`, `Select` and `Pagination`. `useDataTable` and `dataTableColumns` share one feature set (filtering, sorting, visibility, selection, pagination); add `dataTableSelectColumn`, `DataTableColumnHeader`, `DataTableToolbar` and `DataTablePagination` as needed. The primary sorted header exposes `aria-sort`. TanStack keeps a zero-based `pageIndex`; the pagination control receives a one-based `page`. Read state from `table.state`; v9 has no `getState()`.
- **Questionnaire.** From `@shadcn/react`. `Questionnaire` with `shortcuts` (`letters` or `numbers`) makes A–D or 1–9 real keys while focus is in the form; `QuestionnaireItem` takes `name` and `multiple`. `QuestionnaireForm` composes one question with stacked choices or a tray. `QuestionnaireChoices variant="list"` groups choices within one frame. A navigable questionnaire queue uses `QuestionnaireStep` for each jump target in its progress strip. Radio and checkbox indicators are separate elements because anything with `rounded-full` is forced round.
- **HaloSignal and Stat.** `HaloSignal` is the loading signal for work in progress: a dot in a halo with a travelling arc, coloured by `tone` and still under reduced motion. A static state is a plain `StatusDot` with text. `Stat` is a stat tile (label, value, optional note) on a filled card; place tiles in a `<dl>`.
- **Message and Trace.** `Message` is one turn in a conversation (`from="you"` sits in a bubble, `from="agent"` reads as plain content). `Trace` lists an agent's steps as `TraceStep`s with an icon, title, `detail` and `status` (`done`, `running`, `failed`); a step with children opens in place.
- **Attachment.** The application supplies the filename, upload state and preview, remove or retry callbacks. Use `AttachmentTrigger` for a tile preview and `AttachmentAction` for separate actions; name each action with its filename. Context chips in the composer stay as Badges.
- **Resizable.** `ResizablePanelGroup`, `ResizablePanel` and `ResizableHandle` on react-resizable-panels; sizes are percentage strings.
- **Prose.** Our own wrapper for rendered Markdown, after shadcn's Typography page (which ships no component). `size="sm"` tightens it for cards and bubbles. Long-form text only.
- **Utilities.** `styles/shadcn-utilities.css` holds the small shadcn utility classes these components expect; `globals.css` imports it.

### Charts

`Chart` from `@outfitter/parks/components/chart` draws one numeric series in supplied order with equally spaced category labels. Supply `label`, `data` entries with `label` and finite `value`, and optionally `valueLabel`, `formatValue` and `tone`. The scale includes zero, supports negative values and keeps single-point and flat series visible. It aligns to the Card text column when placed directly in `CardContent`. Empty data shows a message. Use a descriptive label and explain the unit in `valueLabel`; the native **View data** disclosure exposes every exact value without relying on color, hover or a pointer. This is a category trend, so dates with unequal intervals need another visualization. The dashboard example demonstrates switching periods.

## Icons

Solar (`@solar-icons/react`) is the only icon library. Import each icon on its own from a style subpath, never from the package root:

```tsx
import { BellIcon } from "@solar-icons/react/linear/bell";
```

Use `linear` by default, `bold` for selected states, and `bold-duotone` for empty states. `linear` glyphs use the rendered icon width to set stroke weight. The default strokes are 1px at 12px, 1.125px at 14px, 1.25px at 16px, 1.5px at 20px and 1.75px at 24px. The `--icon-stroke` seed sets the weight at 24px, and Solar's `strokeWidth` prop and `--solar-stroke-width` override the scale. Do not use `outline`, whose glyphs are filled paths with a fixed weight. `bold` glyphs are filled shapes too, so the seed cannot reach them. Where Solar's `bold` glyph is only a line drawing (check, close, checklist, history, refresh, routing, paperclip, minus, eye-closed, sort-vertical, upload-minimalistic and the git glyphs), import the `linear` one for both states, or it sits at the old, lighter weight beside its stroked neighbours. Mark icons alongside button text with `data-icon="inline-start"` or `"inline-end"` so the button sets the correct padding. Icons take their color from `currentColor` and their size from the component. `bun run lint:icons` enforces the library and glyph import paths, including literal dynamic imports. The gallery inventory is checked against the icons used in source.

### Optical glyph centering

Glyphs are sized and placed by their box. Some look off centre in it anyway: a play triangle carries its weight on the left, a chevron's point sits away from its open side, an arrow's head outweighs its tail. Parks nudges these toward their optical centre, so a glyph alone in a square button, or beside a label, reads as centred without any change at the call site.

`scripts/glyph-offsets.tsx` rasterizes every `linear` and `bold` Solar glyph (linear at the theme's `--icon-stroke`), finds where its weight sits, and writes the shift into `src/styles/glyphs.css`, which `globals.css` imports. Solid glyphs are measured by their pixel mass, line glyphs by the centre of their outline's hull, with a blend between. The shift is half the measured distance, capped at a quarter of the box, dropped when under 0.15px at 16px, and damped by how diagonal it is: a shift along a 45° line cancels, so a diagonal arrow stays where its box puts it, while a glyph whose weight leans mostly one way (a corner arrow with a bar, say) keeps a small shift along that axis. Shifts are stored as a share of the glyph's size, so they scale with it. The rules live in `src/lib/glyph.ts`.

Each glyph's family sets a multiplier in the theme: `--optical-media`, `--optical-caret` (bold chevrons), `--optical-chevron` (linear chevrons, 3, since a thin stroke needs a bigger nudge to read as centred), `--optical-arrow` and `--optical-other`, all 1 otherwise. Set a family to 0 to turn it off. `--optical` on any element scales every glyph inside it, so a context that must place glyphs exactly by their box sets `--optical: 0`. The shift is a `transform`, so a glyph rotated with `rotate-*` (an RTL breadcrumb separator, an open disclosure) carries its shift round with it. Run `bun run ui:glyphs` after upgrading Solar; `bun run check:glyphs` fails in CI when `glyphs.css` is stale.

## Theme

Components read only the CSS variables in `globals.css`. Dark mode follows the system unless the root element carries `.light` or `.dark`; either class also switches a subtree.

Values are stacked, not hard-coded:

- **Seeds** are the few values a theme tunes: radius and padding, the neutral hue and tint, border strength, shadow level, the brand colour. The workbench theme panel sets only seeds.
- **Derived tokens** are built from seeds. Every neutral is a lightness step on the neutral hue and tint, written once with `light-dark()` for both modes. Foregrounds point at the surface text they share (`--card-foreground: var(--foreground)`), and radii step from `--radius` by `--radius-step`.
- **Palettes** are every Tailwind palette name (`red` to `rose`, the four greys and `neutral`), generated into `styles/palette.css` by `bun scripts/ui-palette.ts` from `src/lib/palette.ts`, so `bg-red-500` keeps working while the values are ours. The chromatic palettes are one family: each authors only a hue and how far that hue drifts into the darks, and every palette shares one lightness curve and one chroma target per step, capped inside Display P3. So `-500` reads as the same weight in every hue, where Tailwind's 500s run from lightness 0.59 to 0.80. Yellows and yellow-greens may go further in the lights, where equal chroma reads dull. The greys keep a seed (Tailwind's 500) and `neutral` follows the neutral hue and tint seeds. The brand is a palette name (Luma uses `orange`): `--color-brand-*` points at that palette's steps and `--brand` is its 500. `test/ui-palette.test.ts` checks the CSS matches the script, every step stays in gamut, and same-step lightness stays within a band.
- **Roles** are what components use. Tones map to palettes (destructive red, warning amber, success emerald, info blue, merged purple) and each gives `strong`, `foreground`, `contrast`, `fill` and `border` roles for both modes. Translucent neutrals are named too: `fg-subtle`, `fill-subtle`, `fill`, `fill-strong`, `border-muted`, `border-strong`, `inverse-muted`, `glass`, `focus-ring`.
- **Components** use roles or the Tailwind scale (`p-0.75`, `--spacing(60)`), never a literal colour, a palette step, an ad hoc `/NN` opacity, a `dark:` override or a literal length. The only literals allowed are 1px and 2px hairline offsets. The rules live in `packages/parks/src/rules/source.ts` and ship as `parks check`; `bun run lint:ui-source` applies all of them to package TSX and registry sources, and the same lint command holds the showcase demos to the opacity and `dark:` rules. `parks contrast` (and `bun run check:contrast` for every preset here) scores each normal-size text role on its resting and hover surfaces in light and dark at 4.5:1, including solid and tinted controls. In CI it reports and does not block.

A theme that sets `--primary-seed` (for example `var(--brand)`) replaces the default ink primary.

### Embedded views

Use `applyHostTheme` from `@outfitter/parks/lib/host-theme` on a single embedded document or mode subtree. The default stylesheet and presets are unchanged. The host supplies resolved roles, so this adapter overrides those roles locally after the normal seed calculation. Restore before each update and at teardown. A theme change should leave the components mounted, with their focus and draft intact.

| [MCP Apps variables](https://apps.extensions.modelcontextprotocol.io/api/types/app.McpUiStyleVariableKey.html) | Parks behavior |
| --- | --- |
| Primary background and text | Set page and card together. Secondary text, borders and hover surface accompany a valid pair. |
| Inverse background and text | Supply primary fill and its label as a pair. A checked choice uses the primary through the selection role. |
| Primary ring and info colors | Focus has its own edge and halo. Info text and fill travel together. Status colors remain under Parks control. |
| Sans, mono, weights, text and heading sizes | Use available local fonts. Each pixel size needs matching line height. Text xs through lg map to xs, sm, base and lg. Headings sm through 3xl map to xl through 6xl. |
| Medium and large radii | Use round field and panel corners. The separate xs and xl pair exposes `--host-radius-xs` and `--host-radius-xl` so nested controls can calculate a common center. |
| Regular border width and medium shadow | Expose a one to two pixel `--host-border-width` for the view’s strokes and use the shadow for raised frames. |

The optional blue treatment uses published [UI palette](https://github.com/openai/apps-sdk-ui/blob/0f00143c7a639906f1621fe58e1b6be7b5bea46d/src/styles/variables-primitive.css#L207-L228), [focus and info roles](https://github.com/openai/apps-sdk-ui/blob/0f00143c7a639906f1621fe58e1b6be7b5bea46d/src/styles/variables-semantic.css) and [MCP fallback values](https://github.com/openai/mcp-extensions/blob/37f3e8b599ace3bca6bfcf6f7ee3d0df4154e794/typescript/styles.css#L18-L53). These are reference colors. Host personalization can change multiple roles independently. The light primary uses blue 500 for 5.39:1 contrast against white. The dark primary uses a pale blue with dark ink. Verify focus, text and selected states against the actual host surface in each mode.

Unknown properties, resource references, unresolved variable references and missing pairs leave their local roles alone. Host variables can still specify poor color combinations. Keep the original data local to the view and test the rendered result. The [interactive example](https://parks.outfitter.dev/patterns/answer-question) applies a light desktop sample to just the questionnaire.

## Fine print

Use `Footnote` for a short note about a section or action, such as taxes under a total or profile visibility. It renders a muted, small paragraph. Place it directly inside `CardContent` to follow the card title’s text column. Keep spacing between sections in the composition. Use `FieldDescription` for help tied to a field, and associate a relevant note with its control using an `id` and `aria-describedby`. Required instructions and actionable errors need the appropriate field or feedback treatment.
