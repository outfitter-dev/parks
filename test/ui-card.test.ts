import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  Card,
  CardFooter,
  CardTarget,
  CardTitle,
} from "../packages/parks/src/components/card";

describe("Card", () => {
  it("disables the target natively, not the surrounding frame", () => {
    const html = renderToStaticMarkup(
      createElement(
        Card,
        { render: createElement("article") },
        createElement(CardTarget, { disabled: true }, "Webhook")
      )
    );
    expect(html).toMatch(/^<article[^>]*>/u);
    expect(html).toMatch(
      /<button[^>]*\stype="button"[^>]*\sdisabled="">Webhook<\/button>/u
    );
  });

  it("renders a named title link and separate action", () => {
    const html = renderToStaticMarkup(
      createElement(
        Card,
        {},
        createElement(
          CardTitle,
          { render: createElement("h3") },
          createElement(
            CardTarget,
            { render: createElement("a", { href: "/zion" }) },
            "Zion"
          )
        ),
        createElement(
          CardFooter,
          {},
          createElement("button", { type: "button" }, "Save")
        )
      )
    );
    expect(html).toMatch(/<h3[^>]*><a[^>]*href="\/zion"[^>]*>Zion<\/a><\/h3>/u);
    expect(html).toMatch(
      /<\/h3><div[^>]*><button type="button">Save<\/button>/u
    );
    expect(html).not.toContain('data-stretch=""');
  });
});

describe("CardFooter", () => {
  it.each([
    [undefined, "justify-end"],
    ["end", "justify-end"],
    ["start", "justify-start"],
    ["between", "justify-between"],
  ] satisfies [React.ComponentProps<typeof CardFooter>["align"], string][])(
    "aligns %s actions with %s",
    (align, justification) => {
      const html = renderToStaticMarkup(createElement(CardFooter, { align }));
      expect(html).toContain(justification);
    }
  );

  it("preserves an existing caller's alignment override", () => {
    const html = renderToStaticMarkup(
      createElement(CardFooter, { className: "justify-center" })
    );
    expect(html).toContain("justify-center");
    expect(html).not.toContain("justify-end");
  });
});
