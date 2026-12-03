---
"@outfitter/parks": minor
---

Move Avatar and Progress to UI SDK. Progress uses SDK formatting for its visible and accessible values and shows an indeterminate state. Replace custom `showValue` nodes and Base UI formatting props with `format`, `getValueLabel`, or a `ProgressValue` part.

Use `tone` rather than `variant` on Alert, and opt into a live-region role when an announcement is needed. Skeleton, Spinner and unlabeled HaloSignal are decorative; give a standalone Spinner a `label` or name its owning status or action.
