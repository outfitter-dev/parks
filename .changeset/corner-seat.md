---
"@outfitter/parks": minor
---

Card corner pieces now seat themselves concentrically. `CardLead`, `CardAction` and `CardFooter` place each child at `R − r` from both edges, where `r` is the child's own radius, published as `--corner-r` by Button, Badge, Avatar and Mark. Footer buttons keep their own size instead of being forced to one height, and the new `corner-seat` utility lets other containers do the same.
