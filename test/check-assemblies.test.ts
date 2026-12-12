import { describe, expect, it } from "vitest";

import { acceptedReason, clusters } from "../scripts/check-assemblies";
import type { ClassString } from "../scripts/check-assemblies";

const acceptedBadgeButton =
  "border border-transparent focus-visible:focus-ring font-medium inline-flex items-center justify-center shrink-0 text-trim transition-all whitespace-nowrap";
const unrelated =
  "absolute bottom-0 end-0 gap-1 grid h-10 overflow-hidden p-2 shadow-sm start-0 top-0";

function classString(file: string, line: number, names: string): ClassString {
  return { file, line, classes: new Set(names.split(" ")) };
}

describe("assembly cluster exceptions", () => {
  it("accepts only the documented overlap in an accepted file pair", () => {
    const found = clusters([
      classString("badge.tsx", 12, acceptedBadgeButton),
      classString("button.tsx", 24, acceptedBadgeButton),
      classString("badge.tsx", 48, unrelated),
      classString("button.tsx", 72, unrelated),
    ]);

    expect(found).toHaveLength(2);
    expect(
      found.find((cluster) => acceptedReason(cluster) !== undefined)
    ).toBeDefined();
    expect(
      found.find((cluster) => acceptedReason(cluster) === undefined)?.places
    ).toEqual(["badge.tsx:48", "button.tsx:72"]);
  });
});
