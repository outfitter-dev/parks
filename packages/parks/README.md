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

Solid buttons use light theme ink at 95% with Screen blending over an isolated fill. They adjust OKLCH lightness for contrast and darken that fill on hover. Set `--brand-hover-seed` for an intentional brand hover. For a brand primary use `compileTheme` or set `--primary-seed: var(--brand)`, `--primary-foreground-seed: var(--brand-foreground)`, `--primary-hover-seed: var(--brand-hover)` and `--primary-button-hover-seed: var(--brand-hover-seed)` together. The last setting shares any explicit brand hover with the primary button. Run `parks contrast` on the compiled stylesheet and check local overrides on the rendered button.

Import `@outfitter/parks/globals.css` instead of `styles.css` to start from the plain defaults with no theme.

Dark mode follows the system unless the root element carries `.light` or `.dark`; either class also switches a subtree.

## Match an embedded view to its host

An MCP App can opt in after connecting. Use the latest **full** host context at startup and on `hostcontextchanged`. The bridge stays in the app. Parks reads only supported style variables and never installs host font CSS.

```ts
import { applyHostTheme } from "@outfitter/parks/lib/host-theme";

const root = document.documentElement;
let restore: (() => void) | undefined;
function refresh() {
  const context = app.getHostContext();
  restore?.();
  root.classList.toggle("light", context?.theme === "light");
  root.classList.toggle("dark", context?.theme === "dark");
  restore = applyHostTheme(root, context?.styles?.variables);
}
app.addEventListener("hostcontextchanged", refresh);
await app.connect();
refresh();
```

When the view unmounts, remove the listener and call `restore?.()`. For a preview inside a page, pass a dedicated `.light` or `.dark` container with `bg-background text-foreground font-sans text-sm font-normal`. Portals outside that container keep the surrounding theme.

By default the host supplies focus, info and inverse colors where available. Pass `{ accent: "blue" }` as the third argument for a consistent blue primary, ring and info tint. Missing groups keep the existing theme. Compare **Parks**, **Host** and **Host blue** in [Answer a question](https://parks.outfitter.dev/patterns/answer-question) or see the [role mapping](docs/ui.md#embedded-views).

## Check your UI against the Parks rules

The package ships a `parks` command. Follow the [application adoption guide](https://github.com/outfitter-dev/parks/blob/main/docs/adopting-checks.md) to establish coverage, reduce an existing warning baseline and run contrast checks in CI. Add it to your checks:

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

### Intentional contrast exceptions

Run the check without exceptions first. Fix the role when normal text depends on it. If a particular theme only uses a pairing for large text, for example, copy the exact failing pair name before the colon into a reviewed JSON file. Keep a separate file per theme. Run `bunx parks contrast dist/app.css --exceptions contrast.json`.

```json
[
  {
    "pair": "dark popover-foreground on popover",
    "minimum": 3,
    "reason": "Only the large display heading uses this pair. The body uses foreground on card."
  }
]
```

An exception applies to every use of that exact role pair within the checked stylesheet, including the named mode, tone and base when present. It cannot distinguish components. The floor must be greater than 1 and below the usual minimum. The report still prints the measured ratio and reason. A lower result or invalid colour fails. Remove the exception once the default passes. Stale, unknown, duplicate and malformed entries fail the command. A passing exception does not certify accessibility.

### Blends and variable backgrounds

The role check composites flat colours with normal alpha over the page or card. It cannot see an element's blend mode, ancestor opacity, backdrop filters, images or gradients. For example, Chromium renders `#333` on white at 12.63:1 with normal blending but at 1:1 with `mix-blend-mode: screen`. The input colours are identical.

For those cases, test the rendered composition in the consuming app.

1. Reproduce the actual layers, clipping, stacking context and isolation. Freeze animation and use a fixed image or video frame. Cover both themes and the relevant interaction states.
2. Capture the backdrop and a solid swatch of the label colour at the same coordinates, with the same blending and group opacity. Preserve layout and layer boundaries between captures. Use the browser compositor for nested effects. Avoid sampling anti-aliased glyph edges.
3. Compare the two final sRGB pixels with `contrastRatio` from `@outfitter/parks/rules/contrast`. Sweep the area behind the label at each supported crop and keep the lowest ratio and its location. An average can hide disappearing text.
4. Save the fixture and worst-case capture with the review. If the background can vary without bounds, use a controlled backing surface or remove the blend from the text. A passing sample cannot guarantee arbitrary content.

## Find components and trace colours (experimental)

Three commands answer questions from the installed package's own source, theme and guides. They are meant for people and coding agents choosing what to build with, and print JSON with `--json`.

```sh
bunx parks search "empty results"           # components and guide sections for a task
bunx parks inspect button                   # exports, variants, states, colour roles and guides
bunx parks why bg-tone --tone brand         # trace a class or role back to the theme seeds
bunx parks why --color-brand-500            # what a seed reaches
```

`parks why` follows the stylesheet's structure: which role reads which, and which seeds a role depends on. It does not resolve colours or measure contrast; run `parks contrast` on your compiled CSS for that. Search ranks by shared words, so a task described in different words can miss a component; `parks inspect` with a name is exact. The output shape may change before 1.0.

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

## Conversations with participants

`Message from="participant" author="John Muir"` displays the author's name beside optional `avatar`, `metadata` and `actions` slots. Use `metadata` for a native `time` and any labels, and `actions` for named reaction buttons with `aria-pressed`. The avatar is decorative because the visible author already identifies the speaker. Keep interactive controls outside the avatar. Existing `you` bubbles and rich `agent` messages retain their layout.

`MessageComposer` takes a required accessible `label`, controlled `value`, `onValueChange` and a form `onSubmit`. Prevent the form's default submission when handling it in JavaScript. Command/Control + Enter submits, Enter inserts a line, and composition input never submits through the shortcut. Empty drafts and `pending` or `disabled` composers cannot submit. `pending` preserves the draft as read-only and disables Send. Focus moves to the draft before the callback runs so disabling Send keeps a stable focus target.

Supply mention or attachment controls in `actions`. The caller owns suggestion matching, keyboard behavior, insertion, rendering mention markup and persistence. Treat mention names as text. Preserve the draft on failure, show one named error or status using the action-feedback convention, and clear only after successful persistence. The composer never starts a request or announces completion itself. The [participants example](https://parks.outfitter.dev/components/trace) demonstrates caller-owned reactions, mention insertion and submission.
