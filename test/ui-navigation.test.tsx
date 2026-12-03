import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../packages/parks/src/components/pagination";

describe("Pagination native elements", () => {
  it("publishes real URLs and the current page before hydration", () => {
    const html = renderToStaticMarkup(
      <Pagination
        page={2}
        pageCount={3}
        getHref={(page) => `/audit?page=${page}`}
      >
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink page={2} />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
    expect(html).toMatch(/<a [^>]*href="\/audit\?page=1"/u);
    expect(html).toMatch(
      /<a (?=[^>]*href="\/audit\?page=2")[^>]*aria-current="page"/u
    );
    expect(html).toMatch(/<a [^>]*href="\/audit\?page=3"/u);
  });

  it("renders non-submitting buttons for in-memory paging", () => {
    const html = renderToStaticMarkup(
      <Pagination defaultPage={1} pageCount={3}>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink page={1} />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
    expect(html).not.toContain("href=");
    expect(html.match(/<button [^>]*type="button"/gu)).toHaveLength(3);
    expect(html).toMatch(
      /<button (?=[^>]*aria-label="Go to previous page")[^>]*aria-disabled="true"/u
    );
    expect(html).toMatch(/<button [^>]*aria-current="page"/u);
  });
});
