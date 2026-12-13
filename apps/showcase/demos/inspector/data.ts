/**
 * Build-time data for the theme inspector. Runs on the server while the
 * static export renders: it reads the stylesheets and component source that
 * @outfitter/parks ships and hands the page plain, serialisable data. The
 * browser rebuilds the token graph from the same text with the package's own
 * parser, so the trace and file:line references match the shipped files.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { loadParks } from "@outfitter/parks/rules/discover";

import type { InspectorData } from "./model";

/** The package directory, from the showcase (next build) or the repo root. */
function packageRoot(): string {
  const candidates = [
    path.resolve(process.cwd(), "../../packages/parks"),
    path.resolve(process.cwd(), "packages/parks"),
    path.resolve(process.cwd(), "node_modules/@outfitter/parks"),
  ];
  const found = candidates.find((candidate) =>
    existsSync(path.join(candidate, "src/styles/globals.css"))
  );
  if (!found) {
    throw new Error("Theme inspector: cannot find the @outfitter/parks files");
  }
  return found;
}

export function loadInspectorData(): InspectorData {
  const root = packageRoot();
  const read = (file: string) => readFileSync(path.join(root, file), "utf8");
  const parks = loadParks(root);
  return {
    sources: [
      { name: "src/styles/palette.css", text: read("src/styles/palette.css") },
      { name: "src/styles/globals.css", text: read("src/styles/globals.css") },
    ],
    outfitterTheme: {
      name: "src/themes/outfitter.css",
      text: read("src/themes/outfitter.css"),
    },
    // Only `roles` decides which components a change reaches, so the class
    // lists, which are most of the catalog's size, stay on the server.
    catalog: parks.catalog.map((entry) => ({ ...entry, classes: [] })),
  };
}
