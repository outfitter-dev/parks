import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  Card,
  CardContent,
  CardFooter,
  CardTarget,
  CardTitle,
} from "../packages/parks/src/components/card";

const globals = readFileSync(
  join(import.meta.dirname, "../packages/parks/src/styles/globals.css"),
  "utf8"
);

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
  it.each([undefined, "end", "start", "between"] as const)(
    "groups actions at the end with legacy align %s",
    (align) => {
      const html = renderToStaticMarkup(createElement(CardFooter, { align }));
      expect(html).toContain("justify-end");
      expect(html).not.toMatch(/justify-(?:start|between)/u);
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

describe("CardContent text column", () => {
  it("applies card-content and merges explicit horizontal padding overrides", () => {
    const defaultHtml = renderToStaticMarkup(
      createElement(CardContent, {}, "Plain card text")
    );
    expect(defaultHtml).toContain("card-content");
    expect(defaultHtml).toContain("px-(--card-content-px)");

    const overrideHtml = renderToStaticMarkup(
      createElement(CardContent, { className: "px-0" }, "Full bleed")
    );
    expect(overrideHtml).toContain("px-0");
    expect(overrideHtml).not.toContain("px-(--card-content-px)");
  });

  it("defines automatic text-column alignment for bare text, paragraphs and badge rows without touching full-bleed media, tables or lists", () => {
    expect(globals).toContain("@utility card-content");
    expect(globals).toContain(
      "--card-content-px: calc(var(--frame-space) * (1 + var(--inset-ratio)))"
    );
    expect(globals).toContain(':where([data-slot="card-content"])');
    expect(globals).toContain('div:has(> [data-slot="badge"])');
  });
});
