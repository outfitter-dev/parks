import { describe, expect, it } from "vitest";

import {
  evaluateChangesetCoverage,
  isConsumerChange,
  validateChangeset,
} from "../scripts/check-changesets";

const validChangeset = `---
"@outfitter/parks": patch
---

Keep Button labels readable. No migration is required.
`;

describe("changeset coverage", () => {
  it("requires a changeset for published package changes", () => {
    const errors = evaluateChangesetCoverage([
      { path: "packages/parks/src/components/button.tsx", status: "M" },
    ]);
    expect(errors[0]).toContain(
      "Consumer-facing changes require a .changeset/*.md entry"
    );
  });

  it("covers package changes with a valid Parks changeset", () => {
    const errors = evaluateChangesetCoverage(
      [
        { path: "packages/parks/src/components/button.tsx", status: "M" },
        { path: ".changeset/steadfast-trees-wave.md", status: "A" },
      ],
      () => validChangeset
    );
    expect(errors).toEqual([]);
  });

  it("rejects empty summaries and changesets for another package", () => {
    expect(validateChangeset('---\n"@outfitter/parks": patch\n---\n')).toBe(
      "must include a consumer-facing summary"
    );
    expect(
      validateChangeset('---\n"other": patch\n---\n\nFix it.\n')
    ).toContain('must target only "@outfitter/parks"');
  });

  it("allows a standalone note that corrects missed release intent", () => {
    const errors = evaluateChangesetCoverage(
      [{ path: ".changeset/steadfast-trees-wave.md", status: "A" }],
      () => validChangeset
    );
    expect(errors).toEqual([]);
  });

  it("only requires a note once generator changes affect package output", () => {
    const config = { path: "packages/parks/components.json", status: "M" };
    expect(evaluateChangesetCoverage([config])).toEqual([]);
    expect(
      evaluateChangesetCoverage([
        config,
        { path: "packages/parks/src/components/button.tsx", status: "M" },
      ])
    ).toHaveLength(1);
  });

  it("covers packed guides and allows generated release files", () => {
    expect(isConsumerChange("docs/authoring.md")).toBe(true);
    expect(isConsumerChange("docs/ui.md")).toBe(true);
    expect(isConsumerChange("THIRD_PARTY_NOTICES.md")).toBe(true);
    expect(isConsumerChange("docs/releases.md")).toBe(false);
    expect(
      evaluateChangesetCoverage([
        { path: ".changeset/steadfast-trees-wave.md", status: "D" },
        { path: "bun.lock", status: "M" },
        { path: "packages/parks/CHANGELOG.md", status: "M" },
      ])
    ).toEqual([]);
  });
});
