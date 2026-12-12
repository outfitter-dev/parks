import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  Badge,
  resolveDismissLabel,
} from "../packages/parks/src/components/badge";
import { EmptyTitle } from "../packages/parks/src/components/empty";
import { GroupLabel } from "../packages/parks/src/components/group-label";
import { InlineCode } from "../packages/parks/src/components/inline-code";
import {
  Item,
  ItemActions,
  ItemGroup,
  ItemTarget,
} from "../packages/parks/src/components/item";
import { Kbd, KbdGroup } from "../packages/parks/src/components/kbd";
import { Mark } from "../packages/parks/src/components/mark";
import { Prose } from "../packages/parks/src/components/prose";
import { SectionHeaderTitle } from "../packages/parks/src/components/section-header";

describe("frame and row semantics", () => {
  it("keeps selection and named removal as separate native buttons in a list item", () => {
    const html = renderToStaticMarkup(
      createElement(
        ItemGroup,
        { render: createElement("ul"), "aria-labelledby": "filters" },
        createElement(
          Item,
          { render: createElement("li"), selected: true },
          createElement(ItemTarget, { "aria-pressed": true }, "Riverside"),
          createElement(
            ItemActions,
            {},
            createElement(Badge, { onDismiss: () => null }, "Weekend")
          )
        )
      )
    );
    expect(html).toMatch(/^<ul[^>]+aria-labelledby="filters"[^>]*><li[\s>]/u);
    expect(html).toMatch(
      /<button[^>]+aria-pressed="true"[^>]*>Riverside<\/button>/u
    );
    expect(html).toMatch(
      /<\/button><div[^>]+data-slot="item-actions"[^>]*><span[^>]*>.*<button type="button" data-slot="badge-dismiss" aria-label="Remove Weekend"/u
    );
    expect(html).not.toContain('data-stretch=""');
  });

  it("takes a contextual name for rich badge labels", () => {
    const html = renderToStaticMarkup(
      createElement(
        Badge,
        { onDismiss: () => null, dismissLabel: "Remove Weekend filter" },
        createElement("strong", {}, "Weekend")
      )
    );
    expect(html).toContain('aria-label="Remove Weekend filter"');
  });

  it("falls back from blank removal names without guessing rich labels", () => {
    expect(resolveDismissLabel(undefined, "Weekend")).toBe("Remove Weekend");
    expect(resolveDismissLabel("Remove Weekend filter", "Weekend")).toBe(
      "Remove Weekend filter"
    );
    expect(resolveDismissLabel("  ", "Weekend")).toBe("Remove Weekend");
    expect(
      resolveDismissLabel(undefined, createElement("strong", {}, "Weekend"))
    ).toBe("Remove");
  });

  it("keeps document semantics and doesn't create extra controls or announcements", () => {
    const html = renderToStaticMarkup(
      createElement(
        Prose,
        {},
        createElement(SectionHeaderTitle, {}, "Map"),
        createElement(EmptyTitle, { render: createElement("h3") }, "No hikes"),
        createElement(GroupLabel, { id: "filters" }, "Filters"),
        createElement(Mark, { "aria-hidden": true }, "1"),
        createElement(InlineCode, {}, "parks"),
        createElement(KbdGroup, {}, createElement(Kbd, {}, "K"))
      )
    );
    expect(html).toMatch(/<h2[^>]*>Map<\/h2><h3[^>]*>No hikes<\/h3>/u);
    expect(html).toMatch(/<p[^>]+id="filters"[^>]*>Filters<\/p>/u);
    expect(html).toMatch(/<span[^>]+aria-hidden="true"[^>]*>1<\/span>/u);
    expect(html).toMatch(
      /<code[^>]*>parks<\/code><kbd[^>]*><kbd[^>]*>K<\/kbd><\/kbd>/u
    );
    expect(html).not.toMatch(/<button|aria-live|aria-keyshortcuts/u);
  });
});
