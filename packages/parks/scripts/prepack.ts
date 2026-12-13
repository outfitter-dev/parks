import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const packageRoot = path.join(import.meta.dirname, "..");
const repoRoot = path.join(packageRoot, "../..");
const docs = path.join(packageRoot, "docs");

mkdirSync(docs, { recursive: true });
cpSync(
  path.join(repoRoot, "THIRD_PARTY_NOTICES.md"),
  path.join(packageRoot, "THIRD_PARTY_NOTICES.md")
);
cpSync(path.join(repoRoot, "docs/ui.md"), path.join(docs, "ui.md"));

const authoring = readFileSync(path.join(repoRoot, "docs/authoring.md"), "utf8")
  .replaceAll("](../packages/parks/", "](../")
  .replaceAll(
    "](../apps/",
    "](https://github.com/outfitter-dev/parks/blob/main/apps/"
  );
writeFileSync(path.join(docs, "authoring.md"), authoring);
