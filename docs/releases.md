# Parks releases

The package changelog records every version created from merged Changesets. GitHub releases expose those repository versions, while npm is the source of truth for versions consumers can install. Check `npm view @outfitter/parks versions --json` before documenting an upgrade target.

## Upgrade from 0.7 to 0.16.0

This guide covers every change from 0.7.0 to 0.16.0 that a consuming app may need to act on. Find your installed version in the table, start at that step and read down. Each step lists the breaking API changes, what will look different, the `parks check` rules that may start reporting and what to do. [`packages/parks/CHANGELOG.md`](../packages/parks/CHANGELOG.md) has the full entry for every version.

Some versions have GitHub release records but were never published to npm: 0.8.1, 0.9.0, 0.12.1, 0.12.2, 0.13.0, 0.14.0 and 0.15.0. Their changes ship in the next npm version, so each step below starts and ends on a version you can install.

| Installed version | Start at                                       |
| ----------------- | ---------------------------------------------- |
| 0.7.0 or 0.7.1    | [0.7.0 to 0.7.2](#070-to-072)                  |
| 0.7.2             | [0.7.2 to 0.8.0](#072-to-080)                  |
| 0.8.0             | [0.8.0 to 0.10.0](#080-to-0100)                |
| 0.10.0            | [0.10.0 to 0.11.1](#0100-to-0111)              |
| 0.11.0 or 0.11.1  | [0.11.1 to 0.12.0](#0111-to-0120)              |
| 0.12.0            | [0.12.0 to 0.12.3](#upgrade-from-0120-to-0123) |
| 0.12.3            | [0.12.3 to 0.13.1](#0123-to-0131)              |
| 0.13.1            | [0.13.1 to 0.16.0](#0131-to-0160)              |

The verified npm target for this guide is 0.16.0, published December 15, 2026. Check npm’s `latest` tag and read any newer changelog entries before choosing a later version. You can install 0.16.0 in one step. Read every section from your starting version down before you do, and work through the migrations in order.

```sh
bun add @outfitter/parks@0.16.0
```

### Before you upgrade

- **Record a baseline.** Run `bunx parks check` (or `bunx parks check <your source root>`) and your Oxlint configuration with the Parks plugin, and note the current findings so new ones stand out. Take screenshots of the screens you care about in light and dark mode.
- **List your copied registry blocks.** Upgrading the package does not change files you added with `shadcn add`. Note which blocks you copied and how you changed them; see [Re-sync copied registry blocks](#re-sync-copied-registry-blocks).
- **List your theme overrides.** Note every Parks variable your stylesheet sets after the import, and whether it is a seed such as `--brand` or a derived role such as `--brand-hover`; see [Custom themes](#custom-themes).

After the upgrade:

- Run `bun run typecheck` (or your app's equivalent) and fix the API changes listed for each step.
- Run `bunx parks check` and Oxlint again. New findings come from the rules named in each step. Fix the class names, or keep a deliberate exception with `// parks-ignore <rule>: <reason>` on the line above or on the same line.
- If you change colour seeds or override roles, run `bunx parks contrast <compiled.css>` against your compiled application stylesheet. It needs `playwright-core` and Chromium; see the [package README](../packages/parks/README.md#check-your-ui-against-the-parks-rules).
- Compare your screenshots against the baseline. Accept the visible changes listed for each step as intended, and update visual snapshots after reviewing them rather than restoring the previous values.
- Re-sync your copied registry blocks.

### 0.7.0 to 0.7.2

Breaking API changes: none.

Visible changes:

- `Separator`, the `ButtonGroup` separator, vertical `ToggleGroup` and `ScrollArea` scrollbars now match their orientation. Horizontal separators that drew with no height now appear (0.7.1).
- `CardContent` insets fields, choice cards, progress bars, textareas, selects and input groups to the card title's column, as it already did for inputs. `Item size="xs"` rows placed directly in a card line up with the title (0.7.1).
- In an `Item size="xs"` row, `ItemDescription` shrinks to the small size only when the row also has a title (0.7.1).
- The Select popup edge aligns with its trigger while the selected label stays in place (0.7.2).

Lint: `lone-outline-button` no longer reports outline buttons inside a `ButtonGroup` (0.7.2).

Migration: remove any spacing you added to work around a missing separator or a misaligned card field. 0.7.2 adds `start` and `between` alignment to `CardFooter`, but 0.8.1 deprecates that prop, so use the classes shown in the next steps instead.

### 0.7.2 to 0.8.0

0.8.0 moves the interactive components from Base UI to UI SDK while keeping Parks styling. Most of the migration is in this step.

Breaking API changes:

- **Menus.** Menu and Alert Dialog content portal automatically; use `container` instead of the standalone portal parts. Use `onSelect` instead of `onClick` for menu actions, so they also run on keyboard selection, and `closeOnSelect` instead of `closeOnClick`.

  ```tsx
  // Before
  <DropdownMenuItem onClick={archive} closeOnClick={false}>Archive</DropdownMenuItem>
  // After
  <DropdownMenuItem onSelect={archive} closeOnSelect={false}>Archive</DropdownMenuItem>
  ```

- **Tooltip and Popover.** Remove `TooltipProvider` and set any custom timing on `Tooltip`. Move popover hover timing to the root and pass an anchor element rather than a ref.
- **Combobox.** List children use the SDK's list state instead of the old Collection part, chips take an explicit `value`, and the chip list anchors automatically.
- **Select and Dialog.** Select uses SDK value and change details; use `SelectGroupLabel` for option group headings and let `SelectContent` render scroll controls. `DialogContent` manages its own backdrop and mounting.
- **Disclosure, tabs and pagination.** Wrap each accordion trigger in an `AccordionHeader`, set tab activation on the `Tabs` root, and replace per-link `href` and `isActive` on pagination with one-based page state and an optional `getHref`.

  ```tsx
  // Before
  <AccordionItem value="wake">
    <AccordionTrigger>When does an agent wake?</AccordionTrigger>
  </AccordionItem>
  // After
  <AccordionItem value="wake">
    <AccordionHeader>
      <AccordionTrigger>When does an agent wake?</AccordionTrigger>
    </AccordionHeader>
  </AccordionItem>
  ```

- **Form controls.** Input, Textarea, Switch, Toggle, ToggleGroup and InputOTP use string text values and SDK change callbacks. An input group takes one `InputGroupInput` or `InputGroupTextarea` as its focus target. For InputOTP, move root styles from `containerClassName` to `className`. Use `checked="indeterminate"` for a mixed Checkbox and `Field invalid` for app-owned validation.
- **Button as a link.** Pass the anchor with `render` and omit `nativeButton`.

  ```tsx
  <Button render={<a href="/settings" />}>Settings</Button>
  ```

- **Alert, Progress and loading states.** Use `tone` instead of `variant` on Alert, and opt into a live-region role when an announcement is needed. Replace custom `showValue` nodes and Base UI formatting props on Progress with `format`, `getValueLabel` or a `ProgressValue` part. Skeleton, Spinner and an unlabelled HaloSignal are decorative; give a standalone Spinner a `label` or name its owning status or action.
- **Toast.** Mount one `Toaster` and call `toast(message, options)`, a shortcut such as `toast.success(message)`, or `toast.promise`. Replace `actionProps` with `action: { label, onAction }`, and the Base UI provider, portal and viewport with `ToastRegion`. Use `createToaster()` with `toaster` for a scoped queue.

  ```tsx
  toast("Delivery failed", {
    action: { label: "Retry delivery", onAction: deliver },
  });
  ```

- **Card and Item.** Both are noninteractive frames. Move a frame's main link or button to `CardTarget` or `ItemTarget` and keep other controls independent. Compose native list elements and heading levels with `render`. A dismissible Badge is noninteractive outside its named remove button.
- **Data Table** uses Parks Pagination, including direct page selection, and exposes the primary sort direction on the header. TanStack still owns sorting, filtering, visibility, selection and pagination state.
- **Registry.** The `ask` and `ask-queue` blocks are now `questionnaire` and `questionnaire-queue`. Stacked and tray questionnaires use controlled selections.

Visible changes: Data Table shows Parks Pagination. Progress can show an indeterminate state. Breadcrumbs keep focus when an item moves out of the overflow menu. The public stylesheet declares the UI SDK cascade layer before Tailwind; the stylesheet and component import paths are unchanged.

Lint: no new rules.

Migration: work through the type errors, then exercise every menu, dialog, combobox and toast by keyboard. Re-add the renamed questionnaire blocks (see [Re-sync copied registry blocks](#re-sync-copied-registry-blocks)).

### 0.8.0 to 0.10.0

This step includes 0.8.1 and 0.9.0, which were not published to npm.

Breaking API changes:

- The `CardFooter` `align` prop is deprecated and ignored; footer actions group at the end (0.8.1).

  ```tsx
  // Before
  <CardFooter align="between">…</CardFooter>
  // After
  <CardFooter className="justify-between">…</CardFooter>
  ```

  Use `className="justify-start"` for start alignment.

Visible changes:

- Cards use primary selected rings and tighter header and footer spacing. When a card header has both meta and actions, those slots move below the description on narrow cards (0.8.1).
- Rectangular badges have less label padding. Selected Combobox chips use Badge styling, and Select options are inset vertically (0.8.1).
- Card, Field choice and Questionnaire outlines use the shared primary selection colour (0.8.1).
- Every component uses the shared focus utilities. Focusable elements without their own indicator get the text outline in place of the browser's; an invalid field or button strengthens its halo on focus; attachment tiles, Combobox chip fields and radio choice cards show one focus indicator instead of two (0.9.0).
- Checkbox, Radio, Switch and Questionnaire choices take their checked colours from the `selection` role, and text fields, Select triggers and input groups draw one shared box. A selected table row uses `fill`, like a selected Item or pressed Toggle (0.10.0).
- Solar Linear strokes follow the rendered size: 1.25px at 16px and 1.5px at 20px (0.10.0).

Lint:

- `selection-colour` reports a direct brand or primary ring, border or outline under a selected or checked state (0.8.1), and a primary fill under a checked state (0.10.0). Use `ring-selection`, `border-selection` or `bg-selection`.
- `focus-indicator` (new in 0.9.0) reports a ring width, ring colour or outline written under a focus variant. Use `focus-ring`, `focus-ring-sm` or `focus-outline`, as in `focus-visible:focus-ring`.
- `selected-fill` (new in 0.10.0) reports a fill under a selected, checked or pressed state outside the shared set. Use `bg-fill` for a selected row, item or toggle and `bg-selection` for a checked control.

Migration: replace `CardFooter align`, then replace hand-built focus rings and selected or checked colours with the utilities the rules name.

### 0.10.0 to 0.11.1

Breaking API changes:

- `@base-ui/react` is no longer a runtime dependency of Parks (0.11.0). If your app imports it directly, declare it in your own `package.json`.
- Avatar sizes follow the control ladder: `xs` 24px, `sm` 28px, `default` the theme's control height, `lg` 36px and a new `xl` 40px. An `lg` avatar was 40px; use `xl` to keep that size (0.11.0).
- Theme presets in `@outfitter/parks/lib/theme` name a control step instead of a pixel height: `shape.control` takes `"sm"`, `"default"` or `"lg"` (28, 32 and 36px) (0.11.0).

  ```ts
  // Before
  shape: {
    control: 32;
  }
  // After
  shape: {
    control: "default";
  }
  ```

Visible changes:

- `CardContent` aligns bare text, direct prose blocks and inline tag rows to the card title column. Full-bleed media, tables and lists are unchanged (0.11.0).
- Dialog and Sheet close buttons, icon-only `ToastClose` and `ComboboxClear` share one `CloseButton`, seated concentrically in the corner. `SelectList` padding is even (0.11.0).
- Nested Parks and Base UI overlays dismiss independently on Escape instead of closing outer dialogs (0.11.0).
- `Command` and `CommandDialog` use concentric radii, corner-seated `StatusDot`s line up in `CardAction`, and a card ending in form or choice controls gets bottom padding equal to its inset (0.11.1).

Lint: `parks check` reports repeated utility class groups as advisories, with `--json` output. Advisories do not change the exit code (0.11.0).

Migration: check avatar sizes, move theme presets to named steps, and remove manual padding that aligned text in `CardContent`.

### 0.11.1 to 0.12.0

Breaking API changes: none.

Visible changes: none in the components.

Lint: four rules join `parks check` and fail it like the existing rules.

- `ui-emoji`: emoji in UI copy or controls. Use a Solar icon or plain text.
- `decorative-gradient`: gradient utilities or CSS gradient functions. Use a flat colour role.
- `tactical-eyebrow`: numbered or slash-prefixed decorative headings such as `01 // …`. Use plain words with `SectionHeader`, `GroupLabel` or `text-ui-label`.
- `steady-live-badge`: `live` pulsing on a `Badge` or `StatusDot` paired with a settled label such as `Synced`. Reserve `live` for in-flight work.

Migration: fix or justify each new finding. [Building UI with Parks](authoring.md#keep-screens-quiet) explains the conventions behind these rules.

### Upgrade from 0.12.0 to 0.12.3

Versions 0.12.1 and 0.12.2 have GitHub release records but were not published to npm. The next public npm version after 0.12.0 is 0.12.3, and it contains the changes recorded under all three headings in [`packages/parks/CHANGELOG.md`](../packages/parks/CHANGELOG.md).

Upgrade directly:

```sh
bun add @outfitter/parks@0.12.3
```

Consumer impact and migration:

- `parks check` now fails when its target contains no source files and reports the checked file count. Point the command at the app's actual source root if a formerly empty default scan now fails.
- Data Table selection controls are disabled when no eligible rows can be selected. Verify a mixed page selects only eligible rows and a page with none disables its select-all control.
- Switches now show their focus and invalid rings. Keyboard-focus a valid and invalid Switch in light and dark mode and check that both states remain distinct.
- A Combobox chip with a blank custom removal label falls back to `Remove {item label}`; a rich label falls back to `Remove`. Verify removing a chip does not activate an ancestor Card or Item action.
- Normal-size solid and tinted control labels now meet WCAG 4.5:1 at rest and on hover. Compare neutral, destructive, brand and success Button, Badge and Mark states in light and dark mode; custom theme seeds should preserve a readable foreground and hover direction.
- Prose links use the stronger brand role, retain their underline and thicken only the hovered link's underline. Compare links on page and Card backgrounds in both modes.
- A Questionnaire choice group is named by its question legend without a second `Options` label. Verify the accessibility tree exposes one named radio group and retains every choice name.
- The installed package includes version-matched authoring and UI guides under `@outfitter/parks/docs`. Existing web links continue to work; no migration is required.
- `parks contrast` reports actionable setup guidance when the optional `playwright-core` dependency is missing. Install the dependency and Chromium as described in the package README when using that command.

The stronger contrast roles make some light-mode solid and strong semantic fills darker. Update intentional visual snapshots after reviewing that difference instead of restoring the previous palette steps. If a custom theme becomes too dark, adjust its colour and foreground seeds together, keep any explicit hover seed moving toward the readable side, and run `parks contrast` against the compiled application stylesheet before shipping.

### 0.12.3 to 0.13.1

Version 0.13.0 has a GitHub release record but was not published to npm. 0.13.1 contains its changes.

Breaking API changes:

- `parks contrast` output changes: pair names use single spaces, ratios have three decimals, and failures and exceptions are counted separately. Update any script or snapshot that parses the output (0.13.0).

Visible changes: when a theme overrides `--brand` with its own colour and sets no `--brand-hover-seed`, the hover fill of solid brand and brand-primary controls moves away from the label colour in both modes. A brand with a light label may hover darker than before. Palette themes and ink primary controls need no migration (0.13.1).

Lint: no new rules. `parks contrast` accepts `--exceptions file.json` for reviewed, theme-specific contrast floors; the default stays 4.5:1 (0.13.0). See [Intentional contrast exceptions](../packages/parks/README.md#intentional-contrast-exceptions).

Migration: if you set a custom brand colour, run `parks contrast` against your compiled stylesheet and review brand Button hover states in both modes.

### 0.13.1 to 0.16.0

0.14.0 and 0.15.0 have GitHub release records but were not published to npm. 0.16.0 includes both.

Breaking API changes: none. Discovery commands and their JSON output are experimental and may change before 1.0.

Visible changes: solid Button labels use the light theme foreground at 95% with Screen blending in both modes. Bright fills darken through OKLCH lightness adjustment, including neutral primary buttons in dark mode. The default and destructive aliases share this behavior; other button variants and badges retain their colors.

Migration:

- Review solid Button rest and hover states in light and dark mode, especially custom colors and visual snapshots. Override `--button-solid`, `--button-solid-ink` and `--button-solid-hover` on the button when a deliberate custom treatment is needed.
- Brand buttons still honor `--brand-hover-seed`. When mapping primary to brand manually, also set `--primary-button-hover-seed: var(--brand-hover-seed)` to share an explicit hover. See [Custom themes](#custom-themes).
- Run `parks contrast` against the compiled application stylesheet, then check the actual rendered solid buttons. The role check cannot prove the result of Screen blending and surrounding layers. Follow the [rendered contrast procedure](../packages/parks/README.md#blends-and-variable-backgrounds) for custom compositions.

Lint: no new rules. The experimental discovery commands added in 0.14.0 help find primitives and understand token dependencies:

```sh
bunx parks search "empty results"
bunx parks inspect button
bunx parks why bg-tone --tone brand
```

They describe the installed package and do not measure contrast. Apps that do not use them need no tooling migration.

Host theming is opt-in. An embedded MCP App can import `applyHostTheme` from `@outfitter/parks/lib/host-theme`, pass the latest full host style variables after connection and on host-context changes, and choose the host accent or `{ accent: "blue" }`. Call the returned restore function before applying replacement values and when the view closes. Missing style groups retain Parks defaults. Follow the [connection and cleanup example](../packages/parks/README.md#match-an-embedded-view-to-its-host), including the light/dark class handling. Verify theme changes, partial host contexts, portal placement and restoration in the actual host. Standalone apps keep their existing theme.

## Maintaining this guide

After a release is visible on npm, verify the version and tarball with a clean install. Update this guide’s explicit target, install command, starting-version table and migration sections from the changelog. Check which intervening versions actually reached npm before calling them installable. Review theme override advice against the new behavior and keep a dated target when newer versions have not yet been covered.

## Re-sync copied registry blocks

Registry blocks are source files copied into your app by `shadcn add`. They depend on `@outfitter/parks`, but upgrading the package never changes them. The registry at `parks.outfitter.dev/r` serves the current blocks, which are checked against the public npm package before each deploy, so re-sync after upgrading to the latest version.

**Find your blocks.** `shadcn add` writes each block under your `components` alias, so the defaults are `components/parks/app-shell/`, `components/parks/code-block/`, `components/parks/questionnaire/` and `components/parks/questionnaire-queue/`. If you moved them, search for their exports: `AppFrame`, `SidebarPanel`, `CodeBlock`, `QuestionnaireQueue`, or a file that re-exports `QuestionnaireForm`.

**Compare your copy.** With the `@outfitter` registry in `components.json` (see the [repository README](../README.md#registry)), preview the update without writing files:

```sh
bunx shadcn@latest add @outfitter/app-shell --dry-run   # lists files that would change
bunx shadcn@latest add @outfitter/app-shell --diff      # shows the diff for each file
```

Lines marked `-` are in your copy and lines marked `+` are in the current block. If you moved a block, add it to a scratch directory with the same `components.json` and diff the two folders instead.

**Keep your extensions.** Record what your copy adds before overwriting it, then either apply the upstream hunks to your copy by hand or run `bunx shadcn@latest add @outfitter/<block> --overwrite` and re-apply your extensions. Keep extensions at the call site where you can, by passing props and children rather than editing the block, so the next re-sync is a clean overwrite.

Fixes and renames that copies miss:

- **`ask` and `ask-queue` are now `questionnaire` and `questionnaire-queue` (0.8.0).** Add the new block, move your extensions across and delete the old files. The queue block needs `@outfitter/parks` 0.8.0 or later.
- **`app-shell` keeps focus across responsive navigation.** If the frame crosses the docking width while focus is in the sidebar, focus stays in the docked sidebar or moves to the page's Show sidebar toggle, instead of falling back to the page body. This fix is in the block only, not in the package, so a copy made before it stays affected until you re-sync. If you extended the shell, check that your copy has the `toggleRef` on `SidebarToggle` and the layout effect that focuses it when the frame becomes narrow.

## Custom themes

A theme tunes **seeds** such as `--brand`, `--neutral-hue` and `--radius`, and the stylesheet derives every role from them in light and dark ([UI conventions](ui.md)). Override seeds where you can. Overriding a derived **role** directly, such as `--brand-hover` or `--primary`, replaces the derivation, so later Parks fixes to that role no longer reach your theme.

- **Hover.** 0.13.1 derives the brand hover fill away from its label. From 0.16.0, solid buttons use light Screen-blended ink and adjust fill lightness for contrast. An explicit `--brand-hover-seed` still controls brand hover. Check its rendered contrast with the label and surrounding layers.
- **Brand as primary.** Set `--primary-seed: var(--brand)`, `--primary-foreground-seed: var(--brand-foreground)`, `--primary-hover-seed: var(--brand-hover)` and `--primary-button-hover-seed: var(--brand-hover-seed)` together.
- **Contrast.** From 0.12.3, normal-size solid and tinted control labels must meet 4.5:1 at rest and on hover in every preset. Some light-mode semantic fills became darker. A custom brand that was close to the line may now fail: adjust colour and foreground seeds together.
- **Verify.** Run `bunx parks contrast <compiled.css>` against your compiled application stylesheet after every seed or role change. For a pairing you have reviewed, such as one used only for large text, record a theme-specific floor with `--exceptions` (0.13.0) rather than editing the roles to pass.
