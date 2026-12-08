import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ButtonGroupText } from "../packages/parks/src/components/button-group";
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

describe("ButtonGroupText render composition", () => {
  it("runs the wrapper click when the render target cancels navigation", () => {
    const calls: string[] = [];
    const captureClick =
      vi.fn<(handler: ComponentProps<"a">["onClick"]) => void>();
    function Link({ onClick, ...props }: ComponentProps<"a">) {
      captureClick(onClick);
      return <a {...props} onClick={onClick} />;
    }

    const html = renderToStaticMarkup(
      <ButtonGroupText
        onClick={() => calls.push("wrapper")}
        render={
          <Link
            href="/audit"
            onClick={(event) => {
              calls.push("link");
              event.preventDefault();
            }}
          />
        }
      >
        Audit log
      </ButtonGroupText>
    );
    expect(html).toMatch(/<a[^>]+href="\/audit"[^>]*>Audit log<\/a>/u);
    const click = captureClick.mock.lastCall?.[0];
    if (!click) {
      throw new Error("The composed link has no click handler.");
    }
    const nativeEvent = new Event("click", { cancelable: true });
    Reflect.apply(click, undefined, [
      Object.assign(nativeEvent, { nativeEvent }),
    ]);
    expect(nativeEvent.defaultPrevented).toBe(true);
    expect(calls).toEqual(["link", "wrapper"]);
  });

  it("runs the wrapper click when a lazy render target cancels navigation", () => {
    const calls: string[] = [];
    const captureClick =
      vi.fn<(handler: ComponentProps<"a">["onClick"]) => void>();
    function Link({ onClick, ...props }: ComponentProps<"a">) {
      captureClick(onClick);
      return <a {...props} onClick={onClick} />;
    }

    const lazyTarget = {
      $$typeof: Symbol.for("react.lazy"),
      _payload: (
        <Link
          href="/audit"
          onClick={(event) => {
            calls.push("link");
            event.preventDefault();
          }}
        />
      ),
      _init: (payload: unknown) => payload,
    };

    const html = renderToStaticMarkup(
      <ButtonGroupText
        onClick={() => calls.push("wrapper")}
        render={
          lazyTarget as unknown as ComponentProps<
            typeof ButtonGroupText
          >["render"]
        }
      >
        Audit log
      </ButtonGroupText>
    );
    expect(html).toMatch(/<a[^>]+href="\/audit"[^>]*>Audit log<\/a>/u);
    const click = captureClick.mock.lastCall?.[0];
    if (!click) {
      throw new Error("The composed lazy link has no click handler.");
    }
    const nativeEvent = new Event("click", { cancelable: true });
    Reflect.apply(click, undefined, [
      Object.assign(nativeEvent, { nativeEvent }),
    ]);
    expect(nativeEvent.defaultPrevented).toBe(true);
    expect(calls).toEqual(["link", "wrapper"]);
  });
});
