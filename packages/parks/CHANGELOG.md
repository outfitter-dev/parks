# @outfitter/parks

## 0.2.0

### Minor Changes

- 7697bb9: Add a Parks Oxlint plugin for checking component styling, native controls and accessible names on icon buttons in consumer apps.
- 801a929: Add QuestionnaireForm and QuestionnaireStep to the Questionnaire family, and support grouped list choices. Add component variants for a dismiss backdrop, a floating frame, an overlaid status dot and a high-emphasis item description. The registry keeps the existing Ask entry points for compatibility.
- af09c6e: Draw icons as strokes. Components now use Solar's `linear` glyphs in place of `outline`, and the new `--icon-stroke` seed sets their weight on the 24-unit grid. At the default 2 the stroke is 1px on a 12px icon, about 1.33px at 16px and 2px at 24px. Close, check and other glyphs whose `bold` form is only a line drawing now use the `linear` glyph too, so they carry the same stroke.

### Patch Changes

- af09c6e: Tighten rectangular buttons and even out badge spacing. A rectangular button's text padding and corner no longer grow with the corner smoothing, which had been applied twice, so the button hugs its label. A dot on a rectangular badge now sits as far from the edge as from its label, and badge labels are lifted slightly so mostly lowercase text reads as vertically centred. Button and Badge now wrap their text so the vertical trim applies to it: bare text was never trimmed and sat about a pixel high.

## 0.1.1

### Patch Changes

- be92359: Normalize the parks bin path so npm no longer warns at publish.

## 0.1.0

### Minor Changes

- 41a6464: First release of Parks as `@outfitter/parks`: tokens and theme CSS (`styles.css` with Outfitter's default theme, or `globals.css` without one), React components on Base UI, theme presets in `lib/theme`, and a compiled `dist` with declarations for apps outside this repo.
- 1a313ab: Add `HaloSignal`, the loading signal for work in progress, and `Stat`, a stat tile, generalized from the showcase.
- bf0829d: Add the `parks` command: `parks check` applies the Parks source rules to an app's files, and `parks contrast` scores every text role on its surface in light and dark (needs `playwright-core` with Chromium).

### Patch Changes

- bf0829d: Darken the brand fill slightly (15% toward its 600 step) and the light-mode success fill (15% toward emerald-700) so labels on solid brand and success controls reach 3:1.
