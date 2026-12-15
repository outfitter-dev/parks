# Parks

Outfitter's design system: **P**atterns · **A**ssets · **R**ules · **K**its · **S**tyles.

Parks ships as one package, `@outfitter/parks`: tokens and theme CSS, React components, helpers, and the UI rules as a `parks` command. UI SDK powers the shared interactions; some frames still use Base UI's rendering helpers. The showcase and shadcn registry live at `parks.outfitter.dev`.

## Use it in an app

```sh
bun add @outfitter/parks
```

```css
/* app.css */
@import "@outfitter/parks/styles.css";
```

```tsx
import { Button } from "@outfitter/parks/components/button";
```

See [`packages/parks/README.md`](packages/parks/README.md) for theming, the Parks Oxlint plugin, `parks check` and `parks contrast`.

`bun run check:rendered` requires every preset to pass `bun run check:contrast`. The default is 4.5:1. For an intentional exception, review the measured pair and its reason in `contrast-exceptions/<preset-id>.json` (for example, `contrast-exceptions/linear.json`). Use the [package exception format](packages/parks/README.md#intentional-contrast-exceptions). There is no global bypass. Check [blended backgrounds](packages/parks/README.md#blends-and-variable-backgrounds) in the rendered composition as well.

To see what a change does to the showcase, build both checkouts (`bun run build`) and run `bun run report:visual --base <other checkout>`. It captures every section in light and dark, resting, hovered and focused, and writes `visual-report/report.md` with before, after and diff images grouped by page and section. Each change lists the slots whose resolved colour, shadow, border or size moved (measured) and the components, utilities or tokens that probably caused it (inferred). The component map follows named imports of shared class constants in `src/lib` and `src/internal`. It also reports utility changes inherited through other components. These are possible causes because callers can override classes at runtime. The report takes about 95 seconds for the full showcase and never fails a build.

Read [Building UI with Parks](docs/authoring.md) for composing screens from shared primitives and verifying their behavior. Consumer agent instructions can reference this guide.

## Registry

The showcase serves a shadcn registry at `parks.outfitter.dev/r`. Add `"@outfitter": "https://parks.outfitter.dev/r/{name}.json"` to an app's `components.json` registries, then `bunx shadcn add @outfitter/questionnaire-queue`. Blocks depend on `@outfitter/parks` instead of copying its components or tokens. Their sources live in `apps/showcase/registry`, are listed in `registry.json`, and are built by `bun run registry:build`.

`AppNavigation.section` inserts app-owned content below the main sidebar links. `footerItems` uses the same item shape as `items` and appears above the account in the panel and as named icons in the rail. Both are optional. Custom links receive the same `link` renderer as the primary navigation. The section is available in the expanded panel and rail popover.

`QuestionnaireQueue.onAnswer(id, answer)` may return a promise. Resolve only after saving. While it is pending, that question's answer controls are disabled and its progress stays uncommitted. Reject to retain the submitted draft and show a retry action. Errors use a generic message so server details stay private. In controlled mode, the caller updates `answers` after persistence succeeds. Synchronous callbacks remain supported. Retry sends the displayed draft, including edits after a failure. A confirmed save clears the draft so subsequent controlled `answers` updates are visible. An application should make its save operation idempotent when a failed request could already have reached the server.

## Layout

- `packages/parks`: the package. Theme in `src/styles` and `src/themes`, components in `src/components`, helpers in `src/lib`, the rules in `src/rules`.
- `apps/showcase`: every component and composition with fixtures, the live token panel, and the registry sources.
- `test/`: the UI rules, package and registry checks. `scripts/`: `ui:add`, `ui:palette`, `ui:theme`, the consumer and contrast checks.
- `docs/ui.md`: how tones, sizes, rows, cards, headers and the theme fit together.

The code moved here from `outfitter-dev/outpost` with its history.

See [Parks releases](docs/releases.md) for the cumulative upgrade guide from 0.7 to the current release, including versions that have a GitHub release but were not published to npm.

## Work on it

```sh
./scripts/bootstrap.sh
bun run dev              # showcase on http://localhost:3100
bun run check            # lint, format, typecheck and tests
bun run lint:ui-source   # package and registry theme rules, plus showcase opacity and dark-mode rules
bun run check:consumer   # install the packed package and load its public entry points in a throwaway app
```

Production deploys check every block in the built registry with `shadcn add` in a clean app against public npm. If any install fails, the deploy stops and the current showcase and registry stay live. To check without deploying, run `bun run build`, then `bun run check:registry-npm`. The packed consumer check is separate and does not prove an npm release is available.

After building, `bun run check:navigation` checks the showcase interactions. A failure in the responsive shell scenario saves `rendered-artifacts/navigation/shell.zip`, including DOM snapshots, screenshots and network activity. Passing runs discard the trace. CI retains a failing trace as a `navigation-failure-<attempt>` artifact for seven days. Download it and open it with `bunx playwright-core show-trace <path-to-shell.zip>` to inspect the Phone and sidebar interactions. Run these checks only against public fixture data, since traces include the rendered page and its requests.

See `AGENTS.md` for the rules of the repo.

## License

MIT. Third-party code, icons and fonts are listed in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
