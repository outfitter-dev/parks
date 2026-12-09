import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";

import { expect, it } from "vitest";

import { lintPackageTerms } from "../scripts/lint-package-terms";
import { packageSources } from "../scripts/package-sources";

it("checks product terms in package source contents, including ignored and NUL-containing files", () => {
  const root = mkdtempSync(join(tmpdir(), "parks-terms-"));
  const invalid = {
    "src/identifier.ts": "export const outpostTheme = 1;",
    "src/comment.tsx": "// OUTPOST",
    "src/nested/style.css": "a { --OutPost-tone: red; }",
    "src/label.ts": 'export const label = "Outpost";',
    "src/dist/ignored.ts": "/* OutPost */",
    "src/nested/nul.ts": "// \0 Outpost",
  };
  const valid = {
    "src/near.ts": "export const outputTheme = 1;",
    "src/outpost.ts": "export {};",
    "src/unicode.ts": "// outpoſt",
  };
  const excluded = {
    ".gitignore": "dist/",
    "src/nested/style.md": "/* OutPost */",
    "src/nested/style.js": "/* OutPost */",
    "test/style.css": "/* OutPost */",
  };
  try {
    for (const [name, text] of Object.entries({
      ...invalid,
      ...valid,
      ...excluded,
    })) {
      const path = join(root, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    expect(
      packageSources(root)
        .map((p) => relative(root, p))
        .sort()
    ).toEqual(Object.keys({ ...invalid, ...valid }).sort());
    expect(
      [...lintPackageTerms(root)].map(({ path }) => relative(root, path)).sort()
    ).toEqual(Object.keys(invalid).sort());
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
