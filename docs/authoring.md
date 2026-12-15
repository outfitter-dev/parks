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

## Action feedback

Keep feedback beside the action and give each request one state owner. The app owns validation, the pending request, committed data, error messages and retry. Parks supplies the controls and presentation. An action is successful when the app confirms the result; a click or a closed dialog alone does not establish success.

| Situation | Presentation | Announcement |
| --- | --- | --- |
| A short task whose controls remain visible, such as saving a name | Quiet inline text beside the actions | Keep an empty `role="status"` mounted, then update it with pending and completion text. |
| A recoverable failure with a short explanation | Keep the draft and show a local message beside Retry | Use the same polite status when recovery is clear and can wait, as in Edit settings. |
| A failure that needs attention, explanation or a recovery action | `Alert` with `AlertTitle`, `AlertDescription` and, when needed, `AlertAction` | Choose `role="alert"` for a failure that must be announced immediately. Use a polite status for information that can wait. |
| A result after the user leaves the task, or an action without a persistent local surface | A toast through the app's mounted `Toaster` | Let the toast system own its announcement and focus behavior. |

Tone and urgency are independent. `Alert tone="destructive"` supplies appearance. It does not announce anything without a live-region role. A failed background refresh may warrant a polite status, while an error blocking the current action can warrant an immediate alert. Keep recovery instructions visible where the user can act on them. A transient toast should never be the only record of an unresolved failure.

Choose one announcement owner for each transition. Avoid announcing the same result through an inline status, an Alert and a toast together. Use text such as “Saving…”, “Name saved.” or “Could not approve. Try again.” that names the action and its consequence. A nearby `Spinner` is decorative when this text already names the work. Leave its `label` unset.

For a local action, render its status before starting the request. This example shows the feedback surface. The caller supplies the request state and keeps it outside any container made `aria-busy` so announcements can occur while the request runs.

```tsx
import { Spinner } from "@outfitter/parks/components/spinner";

function SaveStatus({ state }: { state: "idle" | "pending" | "saved" }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm">
      {state === "pending" && <Spinner />}
      {state === "pending" ? "Saving…" : state === "saved" ? "Name saved." : ""}
    </p>
  );
}
```

For an actionable failure, keep the error and Retry near the original controls. Use the error message as the only announcement for that transition and clear stale error text when the next attempt begins.

```tsx
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@outfitter/parks/components/alert";
import { Button } from "@outfitter/parks/components/button";

function SaveError({ retry }: { retry: () => void }) {
  return (
    <Alert tone="destructive" role="alert">
      <AlertTitle>Could not save</AlertTitle>
      <AlertDescription>Your draft is still here. Try again.</AlertDescription>
      <AlertAction>
        <Button type="button" onClick={retry}>
          Retry
        </Button>
      </AlertAction>
    </Alert>
  );
}
```

Mount this Alert when a request fails. Keep it visible until retry, an edit that clears the error, or an explicit dismissal. The app's retry handler must reject duplicate submissions while pending, including activation through Enter, pointer input and programmatic calls. If an old request can finish after cancellation or a newer request, prevent its response from overwriting the current state. Preserve inputs on failure and only replace committed values after success.

For a toast, mount one `Toaster` for the app or a deliberately scoped queue, then call `toast.success("Name saved.")` from `@outfitter/parks/components/toast` after confirmed success. See the [toast example](../apps/showcase/demos/overlays.tsx). Avoid creating another toast for the same result when its inline status already announces it.

### Keyboard and focus

Keep the current task usable throughout the request. If disabling a focused Save or Retry button would lose focus, move focus synchronously to a stable draft control before disabling, as [Edit settings](../apps/showcase/demos/patterns/edit-settings.tsx) does. A button can instead remain focusable with `aria-disabled`, provided the app guards every activation path while pending. `aria-disabled` alone does not prevent submission. Keep the action's accessible name clear while showing pending feedback nearby.

Request completion should leave focus where the user moved it. If completion removes the currently focused control, move focus to a stable result heading, the next relevant item, or the containing task's trigger. Check that focus is still inside the disappearing area before moving it. An Alert is announced without focusing it. For field validation, associate the error with the field through the Field family and focus the first invalid field when submission requires correction. See [the form controls](../packages/parks/src/components/field.tsx).

Verify keyboard submission, duplicate activation during pending, a failed request followed by retry, and success. Move focus elsewhere before the response arrives and check that completion leaves it there. Inspect the accessibility tree for the action name, status or alert role, and error association. Check announcements with a screen reader, including that one transition produces one announcement. A static render or accessibility-tree check establishes semantics but cannot prove spoken announcement timing.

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
