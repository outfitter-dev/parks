/**
 * Build-time data for the theme inspector. Runs on the server while the
 * static export renders: it reads the stylesheets and component source that
 * @outfitter/parks ships and hands the page plain, serialisable data. The
 * browser rebuilds the token graph from the same text with the package's own
 * parser, so the trace and file:line references match the shipped files.
 */
import { existsSync } from "node:fs";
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
  const parks = loadParks(packageRoot());
  // The same stylesheets, in the same order, as the package's own graph.
  const sources = parks.sources.filter((source) => !source.theme);
  const theme = parks.sources.find((source) => source.theme);
  if (!theme) {
    throw new Error("Theme inspector: the package has no default theme");
  }
  return {
    sources: sources.map(({ name, text }) => ({ name, text })),
    outfitterTheme: { name: theme.name, text: theme.text },
    // Only `roles` decides which components a change reaches, so the class
    // lists, which are most of the catalog's size, stay on the server.
    catalog: parks.catalog.map((entry) => ({ ...entry, classes: [] })),
  };
}
