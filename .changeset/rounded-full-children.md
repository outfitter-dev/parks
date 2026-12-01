---
"@outfitter/parks": patch
---

Smooth corners: a parent whose classes only round its children (such as Item's `*:data-[slot=badge]:rounded-full`) keeps its smoothed corners instead of turning round. Full pills and dots still render as true capsules and circles, including `rounded-full` behind a state variant and on `::before` or `::after`.
