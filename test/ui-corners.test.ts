import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

const globals = readFileSync(
  join(import.meta.dirname, "../packages/parks/src/styles/globals.css"),
  "utf8"
);

describe("full-round corners", () => {
  test("match the rounded-full class itself, not classes that round children", () => {
    // A substring match turned Item, whose *:data-[slot=badge]:rounded-full
    // rounds only its badges, into a round-cornered card (PARK-20).
    expect(globals).not.toContain('[class*="rounded-full"]');
    expect(globals).toContain('[class~="rounded-full"]');
    expect(globals).toMatch(
      /\[class\*=":rounded-full"\]:not\(\s*\[class\*="\*:"\]/u
    );
  });
});
