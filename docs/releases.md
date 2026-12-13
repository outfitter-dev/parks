# Parks releases

The package changelog records every version created from merged Changesets. GitHub releases expose those repository versions, while npm is the source of truth for versions consumers can install. Check `npm view @outfitter/parks versions --json` before documenting an upgrade target.

## Upgrade from 0.12.0 to 0.12.3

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
