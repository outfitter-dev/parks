# Building UI with Parks

Use this guide when building screens with Parks. Read the installed package's [UI conventions](ui.md) and use the [showcase](https://parks.outfitter.dev) to find current components and supported variants. Consumer agent instructions can link to this guide at `https://github.com/outfitter-dev/parks/blob/main/docs/authoring.md`.

## Start with the affordance

Describe what someone can do and what changes when they do it. Navigation uses a link. An action uses a button. Tabs switch panels. A choice that filters one view needs selection semantics. Search the component family, showcase and existing screens by this behavior, since two implementations may have different names.

Use the existing primitive directly or compose its public parts. Keep product data and layout at the call site. Let the component family own typography, tone, sizes, icons and interaction states. When an option seems missing, try the supported variants in the rendered UI first.

**A second independent implementation of the same affordance is a review blocker.** If the first implementation lives inside a screen, extract the smallest shared primitive or composition and move both callers onto it in the same change. Put a design-system interaction in Parks and a product-specific composition in the app. Reviewers should be able to answer “Which primitive owns this interaction, and do the other instances use it?”

## Find or add a pattern

Start with a task in **Patterns**. For example, [Edit settings](https://parks.outfitter.dev/patterns/edit-settings) shows when a draft becomes a saved name and how to recover from a failed save. If you start with a control, follow the example link from [Inputs](https://parks.outfitter.dev/components/inputs) or [Forms](https://parks.outfitter.dev/components/forms) and use the links at the end of the pattern to return.

The Edit settings example moves focus from Save or Retry to the draft synchronously before the button disables. Enter already leaves focus in the draft, and Cancel returns focus to the restored draft. Request completion never moves focus, because someone may have moved elsewhere while waiting. This focus choice belongs to the pattern example and is separate from the time-zone Select in Settings below.

| When you need to explain… | Put it in… |
| --- | --- |
| A shared value such as spacing, type or color | A foundation in Primitives |
| Presentation rules that change together, like the [segment recipe](../packages/parks/src/lib/segment.ts) | A note beside the affected controls, as in [Tabs and toggles](https://parks.outfitter.dev/components/tabs) |
| A reusable control and its keyboard behavior | Components |
| How several controls fit together, like the queue and detail view in Needs you | Compositions |
| When a user action takes effect and how to recover | Patterns |
| How a task fits into a screen, like changing a name in Settings | Examples |
| How the system works across an entire layout, like a board or blog | Surfaces |

Add a pattern when the task recurs in different contexts and a working example can show the consequence of a choice. Name the decision, show what changes, identify who owns the state and give readers a way to verify recovery. Link the controls and example in both directions. Reuse the pattern when only the layout changes.

## Keep screens quiet

Every border, badge, animation and line of copy should orient the person using the screen or signal a state they need to act on. If removing an element leaves the screen just as clear, leave it out.

- **Separate with space and type before adding boxes.** Prefer spacing, hairlines and typographic scale over wrapping every block in another bordered card, decorative gradient or blur.
- **Show status when it matters, not as reassurance.** Skip badges and dots for normal, perpetual states such as `Synced`, `Active` or `Verified`. Reserve `Badge` and `StatusDot` for states the user needs to notice or act on, and reserve `live` pulsing (or `HaloSignal`) for genuinely active, in-flight work such as deploying, running or recording.
- **Speak to the task, not the implementation.** Write plain, literal labels and descriptions about what the user is doing. Leave build tools, storage details, fixture wiring and UI mechanics out of user-facing copy, and skip filler taglines.
- **Stay in one visual language.** Use Solar icons instead of emoji in controls and headings. Use `SectionHeader` for page sections, `GroupLabel` for lists and menus, and `text-ui-label` for a quiet category overline or metadata column label—never decorative numbered or slash-prefixed eyebrows (`01 // …`).

`parks check` enforces the mechanical part of these rules automatically (`ui-emoji`, `decorative-gradient`, `tactical-eyebrow` and `steady-live-badge`).

## Settings Select

The showcase's [settings example](../apps/showcase/demos/examples/settings.tsx) composes a labelled time-zone field from the [Select family](../packages/parks/src/components/select.tsx). Open **Examples → Settings** in the showcase.

The family owns opening the popup, keyboard navigation, selection, focus, dismissal and the appearance of the trigger and rows. The caller supplies the options, initial value and field label. An app that saves the choice owns draft and committed values and the save operation. The showcase's Save changes button is a fixture without persistence, so use an app fixture to verify that reopening a saved setting restores its value.

Review the popup's visible edge against the trigger and the selected label against the trigger label. These are separate alignment relationships. Check the accessible name from the visible Time zone label, open the list with the keyboard, choose an option, and dismiss with Escape to check focus returns to the trigger. When placing this field in a dialog, exercise that complete flow inside the dialog too.

## Questionnaire tray

Open **Compositions → Needs you** and set **Options → Tray**. The [composition](../apps/showcase/demos/compositions.tsx) uses the [Questionnaire family](../packages/parks/src/components/questionnaire.tsx) for the question, choices and optional shortcuts, and Card's tray variant for the surrounding well. Its shared `AskOptions` composition renders the Cards, Stacked and Tray presentations.

The primitives own choice semantics, focus treatment and shortcut handling. The composition supplies question data, single or multiple selection, marks and the answer callback. The demo keeps answers in memory and routes option choices and text replies through the same answer callback. An app owns validation and durable submission. Identify whether a choice is a draft or commits immediately, and give each transition one owner across presentations and input methods.

Review the question's accessible name, option labels and checked states. Compare text columns and the tray's visible edges with realistic labels. Exercise pointer and keyboard selection and any enabled shortcuts, switch between questions, and check that the expected answers remain. Exercise opening, dismissal and focus return in the containing overlay when the app presents the questionnaire there. Verify an actual submitted result through the app's saved state.

## Verify the result

- Inspect the visible surfaces, labels and controls that should line up. A frame edge and its text column can have different alignment references.
- Name actions by what they do. Include enough context to distinguish repeated actions such as removing different rows.
- Exercise the relevant successful, empty, disabled, error and dismissed states. Use a long label and narrow viewport for layout changes, and light and dark themes for themed surfaces.
- Follow the keyboard path and inspect focus at entry and return. If the app exposes agent actions, verify they reach the same application logic and observable outcome.
- Run the normal lint command and relevant behavior checks. Report the observation that establishes success.

Lint can catch a known reconstruction, an appearance override or a missing static label where its source pattern is recognizable. Repeated calls to a shared primitive are expected. Review catches two differently written controls that offer the same interaction. Rendered checks establish geometry and focus behavior; application checks establish saved outcomes.

Keep dependency API details, selectors and version-specific workarounds in the versioned implementation examples. Update those examples when the implementation changes so this guide can keep expressing the authoring decisions.
