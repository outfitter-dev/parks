import { readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { packageSources } from "./package-sources";

export function* lintPackageTerms(root: string) {
  for (const path of packageSources(root)) {
    const text = readFileSync(path, "utf8");
    const match = /outpost/i.exec(text);
    if (match) {
      const line = text.slice(0, match.index).split("\n").length;
      yield { path, line };
    }
  }
}

if (import.meta.main) {
  const repo = join(import.meta.dirname, "..");
  for (const { path, line } of lintPackageTerms(join(repo, "packages/parks"))) {
    console.error(
      `${relative(repo, path)}:${line}  parks/no-outpost  Keep product-specific terms out of the shared package.`
    );
    process.exitCode = 1;
  }
}
