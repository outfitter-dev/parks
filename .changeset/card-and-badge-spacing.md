---
"@outfitter/parks": patch
---

Use primary selected rings and tighter header and footer spacing on Cards. Reduce label padding on rectangular badges while preserving the placement of marks and remove buttons. Card footer actions now group at the end: the CardFooter `align` prop is deprecated and ignored, so use `className="justify-between"` or `className="justify-start"` for another layout. Card headers with both meta and actions move those slots below the description on narrow cards.
