---
"@outfitter/parks": minor
---

Add experimental `parks search`, `parks inspect <component>` and `parks why <token|role|class>` commands. They read the installed package's own components, theme and guides, so a coding agent can find the right primitive, its variants and states, and trace a colour back to the theme seed before writing UI. Each prints text, or JSON with `--json`. `parks why` lists the components whose own classes read the property, and separately the components that inherit the change by rendering one of them, such as Dialog through Button.

`parks why` explains the stylesheet's structure; it does not resolve colours or prove contrast, so keep running `parks contrast` on your compiled CSS.

The token graph and component map behind them are importable as `@outfitter/parks/rules/tokens` and `@outfitter/parks/rules/catalog`. These modules and the command output are experimental and may change before 1.0.

No migration is required, and nothing rendered changes.
