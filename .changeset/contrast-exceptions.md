---
"@outfitter/parks": minor
---

`parks contrast` now accepts `--exceptions file.json` for reviewed, theme-specific contrast floors. Existing checks keep the default 4.5:1 requirement. If you parse the CLI output, update snapshots for the single-space pair names, three-decimal ratios and separate failure and exception counts.
