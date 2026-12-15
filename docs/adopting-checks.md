# Adopt Parks checks in an application

Use three checks together. `parks check` finds theme and class conventions in source. The Oxlint plugin checks JSX composition, component styling and accessible names. `parks contrast` measures compiled color roles in Chromium. Run them against the application that consumes Parks so local classes and theme overrides are included.

Install Parks in the application, pin the lockfile and invoke its local CLI through package scripts. This avoids downloading a different package when a tool is missing. The examples below assume an application with `src/`, Oxlint 1.95 or later, and a build that writes its complete stylesheet to `dist/app.css`. Adapt those two paths to the actual app.

## Establish coverage and a baseline

Inspect the app’s source roots first. Include routes, shared UI, copied registry blocks and any workspace packages that own screens. Exclude generated output and dependencies. Use the same explicit roots locally and in CI.

```sh
bun add -d oxlint playwright-core
bunx playwright-core install chromium-headless-shell
```

Add scripts to the consuming app’s `package.json`:

```json
{
  "scripts": {
    "ui:theme": "parks check src",
    "ui:jsx": "oxlint --config oxlint.parks.json src --max-warnings=0",
    "ui:contrast": "parks contrast dist/app.css",
    "ui:check": "bun run ui:theme && bun run ui:jsx"
  }
}
```

Create `oxlint.parks.json`, or merge this configuration into the app’s existing Oxlint config while retaining its current checks:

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

Run `bun run ui:theme`, then `bun run ui:jsx`, and retain both reports with the baseline commit. Run the checks separately for this initial inventory so a failure in one does not prevent the other report. `parks check src --json` includes the number of files scanned, errors, problems and advisory repeated class groups. A scan with no source files fails. An empty directory alongside a root that contains source files does not fail on its own, so confirm the reported file count matches the intended coverage even when combining roots. `oxlint --config oxlint.parks.json src --format json` provides diagnostics for an automated inventory.

Fix new work immediately. For a large existing Oxlint backlog, replace the example’s zero warning limit with the measured warning count, then lower it as fixes land. The limit applies to every warning in that invocation. Keep it in source control and review changes to it. A count alone allows one removed warning to hide one new warning elsewhere, so inspect the diagnostic diff against the baseline when changing files. Do not raise the budget to accommodate new findings.

`parks check` has no warning-budget option. Its problems fail the command; repeated-class advisories do not. Fix its problems or add a specific, reviewed exception with `// parks-ignore <rule>: <reason>` on the same line or the line above. Prefer the owning component’s props or theme roles before adding an exception. For gradual rollout, start with a useful explicit source directory that passes and expand the checked roots in tracked follow-ups until all UI is covered.

Keep Oxlint’s JSX rules consistent across the covered files. Fix a file when touching it and remove any obsolete per-file downgrades. A deliberate exception should explain the interaction it preserves. Accessible names derived at runtime still need inspection in the rendered accessibility tree.

## Gate compiled themes in CI

Run the application’s real production build before contrast checks. Pass the CSS containing Tailwind utilities, Parks’ imported stylesheet and the app’s overrides. If the build emits separate theme stylesheets, check each complete theme separately. Do not pass an uncompiled source stylesheet or a glob of chunks.

A Linux CI job can run these commands after the pinned Bun runtime has been installed:

```sh
bun install --frozen-lockfile
bunx playwright-core install --with-deps chromium-headless-shell
bun run ui:check
bun run build
bun run ui:contrast
```

Use the lockfile’s Playwright version for the browser installation. If caching Chromium, key the cache to that version. Preserve failing command exit codes when collecting logs; in Bash use `set -o pipefail` before piping a check through `tee`.

Contrast checks use 4.5:1 for normal text at rest and hover in light and dark modes. Start without exceptions and fix roles that normal text depends on. For a reviewed role used only for large text, follow the package README’s [intentional contrast exceptions](../packages/parks/README.md#intentional-contrast-exceptions). Keep the exception file beside its theme and pass it explicitly:

```sh
parks contrast dist/app.css --exceptions contrast.json
```

Inside CI, put that command in `ui:contrast` so it resolves the installed Parks executable. An exception affects every use of the named role pair in that stylesheet. It cannot distinguish components, and stale or malformed exceptions fail. Keep the reason and review the exception whenever that role’s uses change.

A passing role check does not establish contrast for blend modes, opacity groups or variable image backgrounds. Exercise the consuming app’s actual buttons, overlays and other affected compositions in both themes. Follow the [rendered contrast procedure](../packages/parks/README.md#blends-and-variable-backgrounds) for custom compositions.

## Keep the baseline moving

Run the same scripts before pushing and in required CI. As adoption progresses, lower the Oxlint warning count, expand any partial source coverage and remove obsolete exceptions. On a Parks upgrade, review the [upgrade guide](releases.md), compare findings with the previous baseline and examine changed screens before updating snapshots. Keep app upgrades and copied registry block updates explicit in the change.
