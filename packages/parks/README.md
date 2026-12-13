# @outfitter/parks

Outfitter's design system for React and Tailwind CSS v4: tokens, the theme stylesheet, UI SDK-backed controls, and React compositions. See the [showcase](https://parks.outfitter.dev) and the [repository](https://github.com/outfitter-dev/parks).

## Install

```sh
bun add @outfitter/parks
```

React 19 and Tailwind CSS 4 are peer dependencies.

Installed packages include a version-matched [Building UI with Parks](docs/authoring.md) guide for composing screens from shared primitives and verifying their behavior ([web copy](https://github.com/outfitter-dev/parks/blob/main/docs/authoring.md)). Its [UI conventions](docs/ui.md) cover the theme, component families and visual rules in this release ([web copy](https://github.com/outfitter-dev/parks/blob/main/docs/ui.md)).

## Use

Import the stylesheet once from your app's root CSS. It brings in Tailwind, the Parks tokens and Outfitter's default theme, and tells Tailwind to scan the package's components.

```css
@import "@outfitter/parks/styles.css";
```

Import components by path:

```tsx
import { Button } from "@outfitter/parks/components/button";

export function Save() {
  return <Button>Save</Button>;
}
```

The default theme uses the Allo and JetBrains Mono typefaces when they are loaded (for example from the `allo-font` and `@fontsource-variable/jetbrains-mono` packages) and falls back to the system fonts.

## Tune the theme

A theme sets seeds and the stylesheet derives every colour, radius and shadow from them in light and dark. Override seeds in a `:root` rule after the import; `themes/outfitter.css` lists them all.

```css
@import "@outfitter/parks/styles.css";

:root {
  --brand: #6357aa;
  --neutral-hue: 250;
  --radius: 8px;
}
```

Solid brand controls derive a hover colour away from `--brand-foreground`, so a direct `--brand` override keeps its label contrast in light and dark. Set `--brand-hover-seed` only when the brand needs an intentional hover colour; Parks uses that seed unchanged. If primary controls should use the brand too, set `--primary-seed: var(--brand)`, `--primary-foreground-seed: var(--brand-foreground)` and `--primary-hover-seed: var(--brand-hover)` together. Run `parks contrast` on the compiled consumer stylesheet after changing colour seeds.

Import `@outfitter/parks/globals.css` instead of `styles.css` to start from the plain defaults with no theme.

Dark mode follows the system unless the root element carries `.light` or `.dark`; either class also switches a subtree.

## Check your UI against the Parks rules

The package ships a `parks` command. Add it to your checks:

```sh
bunx parks check            # scans ./src, ./app and ./components
bunx parks check apps/web   # or the paths you name
```

The summary includes the number of source files checked. A scan that finds no `.ts`, `.tsx`, `.js` or `.jsx` files exits unsuccessfully and suggests an explicit target, so a misplaced default scan cannot silently pass. JSON output includes `files` and `errors` alongside `problems` and `advisories`.

It flags class names that drift off the theme:

- `colour-opacity`: an ad hoc `/NN` opacity such as `bg-foreground/10`. Use a translucent role such as `fill-subtle` or `border-muted`.
- `dark-variant`: a colour restated under `dark:`. Roles already carry light and dark values through `light-dark()`.
- `literal-colour` and `palette-colour`: a literal colour or a palette step such as `red-500`. Use a colour role.
- `literal-length`: a bracketed length other than 1px or 2px. Use the Tailwind scale or a token.
- `lone-outline-button`: an outline `Button` with no solid or secondary partner, outside a `ButtonGroup`. Use `variant="secondary"` on its own. Joined controls such as quantity steppers may use outline buttons inside a `ButtonGroup`.
- `selection-colour`: a `brand` or `primary` ring, border or outline under a selected, checked or pressed state. Use `ring-selection` or `border-selection`, so every selected outline shares one role.
- `focus-indicator`: a ring width, ring colour or outline written under a focus variant. Use `focus-ring` for a bordered control, `focus-ring-sm` for a row or small button inside a surface, or `focus-outline` for text, as in `focus-visible:focus-ring`.
- `selected-fill`: a fill under a selected, checked or pressed state that is not one of the shared ones. Use `bg-fill` for a selected row, item or toggle and `bg-selection` for a checked control.
- `inset-on-corner-slot`: `ps-`, `px-` or `pe-inset` on a lead or action slot. Frames pad evenly so a box in a corner shares its centre; only text takes the inset.
- `ui-emoji`: emoji characters in UI copy or controls. Use a Solar icon or plain text instead.
- `decorative-gradient`: Tailwind gradient utilities (`bg-linear-to-*`, `bg-gradient-to-*`, `bg-radial`, `bg-conic`) or CSS gradient functions (`linear-gradient(`, `radial-gradient(`, `conic-gradient(`). Use a flat colour role instead.
- `tactical-eyebrow`: decorative numbered or slash-prefixed headings (`01 // …`, `02 — …`, `// SYSTEM`). Use plain words with `SectionHeader`, `GroupLabel` or `text-ui-label`.
- `steady-live-badge`: `live` pulsing on a `Badge` or `StatusDot` paired with a settled state label (`Synced`, `Active`, `Verified`, `Ready`, etc.). Reserve `live` for active in-flight work.

To keep a deliberate exception, put `// parks-ignore <rule>: <reason>` on the line above or on the same line.

`parks contrast <compiled.css>` scores every normal-size text role on its resting and hover surfaces, in light and dark, against WCAG 4.5:1. That includes the strong and foreground text used on each tone's tint and contrast text on solid controls. It renders the roles in Chromium, so it needs `playwright-core` and its browser:

```sh
bun add -d playwright-core
bunx playwright-core install chromium-headless-shell
bunx parks contrast dist/app.css
```

## Lint React components with Oxlint

Load the Parks plugin in an app that uses the component package. This example uses Oxlint 1.95 and enables warnings on JSX and TSX files. Adjust the file patterns to cover your app's screens and compositions.

```json
{
  "jsPlugins": ["@outfitter/parks/oxlint"],
  "overrides": [
    {
      "files": ["**/*.jsx", "**/*.tsx"],
      "rules": {
        "parks/layout-only-classname": "warn",
        "parks/no-rebuilt-primitives": "warn",
        "parks/icon-button-label": "warn"
      }
    }
  ]
}
```

- `layout-only-classname` checks styling on imported Parks components. Use classes for placement, such as `mt-2` or `w-full`, and component props such as `tone`, `variant` and `size` for appearance.
- `no-rebuilt-primitives` points native controls to their Parks equivalents. Hidden, file and range inputs can use native elements. Native elements supplied directly or conditionally through a Parks `render` prop are supported. Before adding an exception, check whether a Parks component or a variant can express the interaction.
- `icon-button-label` checks icon-only Parks buttons for an accessible name. Name the action, for example `<Button size="icon" aria-label="Search"><SearchIcon /></Button>`.

These checks read JSX and statically recognizable class names. Use the rendered accessibility tree to verify buttons whose labels come from other components or runtime data.

The rules were inspired by [Outtrue](https://github.com/jakubkrehel/outtrue). Run `oxlint` for these JSX checks and `parks check` for Parks' theme rules.
