import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Alert } from "../packages/parks/src/components/alert";
import {
  AttachmentAction,
  AttachmentTrigger,
} from "../packages/parks/src/components/attachment";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../packages/parks/src/components/avatar";
import {
  DataTable,
  DataTablePagination,
  dataTableColumns,
  useDataTable,
} from "../packages/parks/src/components/data-table";
import { HaloSignal } from "../packages/parks/src/components/halo-signal";
import { Progress } from "../packages/parks/src/components/progress";
import { Skeleton } from "../packages/parks/src/components/skeleton";
import { Spinner } from "../packages/parks/src/components/spinner";
import { Stat } from "../packages/parks/src/components/stat";
import { StatusDot } from "../packages/parks/src/components/status-dot";
import { createToaster } from "../packages/parks/src/components/toast";

describe("Progress", () => {
  it("draws counted steps using the same range as the accessible value", () => {
    const html = renderToStaticMarkup(
      createElement(Progress, {
        "aria-label": "Checklist",
        min: 1,
        max: 5,
        value: 3,
        segments: true,
        showValue: true,
      })
    );

    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="Checklist"');
    expect(html).toContain('aria-valuemin="1"');
    expect(html).toContain('aria-valuemax="5"');
    expect(html).toContain('aria-valuenow="3"');
    expect(html).toContain('aria-valuetext="3 of 5"');
    expect(html.match(/data-slot="progress-segment"/gu)).toHaveLength(4);
    expect(html.match(/data-filled=""/gu)).toHaveLength(2);
    expect(html).toMatch(/<span [^>]*aria-hidden="true"[^>]*>3\/5<\/span>/u);
  });

  it("does not display a count or accessible value when progress is unknown", () => {
    const html = renderToStaticMarkup(
      createElement(Progress, {
        "aria-label": "Connecting",
        value: null,
        segments: 5,
        showValue: true,
      })
    );

    expect(html).toContain('data-indeterminate=""');
    expect(html).toContain('data-slot="progress-indicator"');
    expect(html).not.toContain("aria-valuenow");
    expect(html).not.toContain("aria-valuetext");
    expect(html).not.toContain('data-slot="progress-segment"');
    expect(html).not.toContain('data-slot="progress-value"');
  });

  it("uses custom formatting for the visible and accessible values", () => {
    const html = renderToStaticMarkup(
      createElement(Progress, {
        "aria-label": "Backup",
        max: 5,
        value: 2,
        segments: true,
        showValue: true,
        format: (value: number) => `${value} files`,
      })
    );

    expect(html).toContain('aria-valuetext="2 files"');
    expect(html).toContain(">2 files</span>");
  });
});

describe("Avatar", () => {
  it("provides the native image and a named fallback in server markup", () => {
    const html = renderToStaticMarkup(
      createElement(
        Avatar,
        null,
        createElement(AvatarImage, {
          src: "/fixtures/muir.png",
          alt: "John Muir",
        }),
        createElement(
          AvatarFallback,
          null,
          createElement("span", { "aria-hidden": true }, "JM"),
          createElement("span", { className: "sr-only" }, "John Muir")
        )
      )
    );

    expect(html).toMatch(/<img [^>]*alt="John Muir"[^>]*>/u);
    expect(html).toContain('src="/fixtures/muir.png"');
    expect(html).toContain('data-slot="avatar-fallback"');
    expect(html).toContain('<span aria-hidden="true">JM</span>');
    expect(html).toContain('<span class="sr-only">John Muir</span>');
  });

  it("supports every control ladder size from xs to xl", () => {
    for (const size of ["xs", "sm", "default", "lg", "xl"] as const) {
      const html = renderToStaticMarkup(
        createElement(
          Avatar,
          { size },
          createElement(AvatarFallback, null, "JM")
        )
      );
      expect(html).toContain(`data-size="${size}"`);
      expect(html).toContain("size-(--size-h)");
      expect(html).toContain("control-default");
    }
  });
});

describe("feedback announcements", () => {
  it("keeps visual severity quiet unless the caller asks for a live region", () => {
    const quiet = renderToStaticMarkup(
      createElement(Alert, { tone: "destructive" }, "Trail closed")
    );
    const announced = renderToStaticMarkup(
      createElement(
        Alert,
        { tone: "neutral", role: "status" },
        "Trail reopened"
      )
    );
    expect(quiet).toContain('data-tone="destructive"');
    expect(quiet).not.toContain("role=");
    expect(announced).toContain('role="status"');
  });

  it("keeps loading and status marks decorative when the owning region names them", () => {
    const html = renderToStaticMarkup(
      createElement(
        "section",
        { "aria-busy": true, "aria-label": "Trip reports" },
        createElement(Skeleton),
        createElement(Spinner),
        createElement(HaloSignal),
        createElement(StatusDot, { tone: "success" })
      )
    );
    expect(html).toContain('aria-busy="true"');
    expect(html.match(/aria-hidden="true"/gu)).toHaveLength(4);
    expect(html).not.toContain("role=");
  });

  it("names a standalone status without relying on its color or animation", () => {
    const spinner = renderToStaticMarkup(
      createElement(Spinner, { label: "Syncing" })
    );
    const dot = renderToStaticMarkup(
      createElement(StatusDot, { tone: "success", label: "Open" })
    );
    const halo = renderToStaticMarkup(
      createElement(HaloSignal, { label: "Working" })
    );
    expect(spinner).toContain('role="status"');
    expect(spinner).toContain('aria-label="Syncing"');
    expect(spinner).not.toContain('aria-hidden="true"');
    expect(dot).toContain('role="img"');
    expect(dot).toContain('aria-label="Open"');
    expect(halo).toContain('role="img"');
    expect(halo).toContain('aria-label="Working"');
  });
});

describe("data and file display", () => {
  it("pairs a Stat label and formatted value inside one filled Card", () => {
    const html = renderToStaticMarkup(
      createElement(
        "dl",
        null,
        createElement(Stat, {
          label: "Permit fee",
          value: "$1,250.00",
          note: "Per season",
        })
      )
    );
    expect(html).toContain('data-slot="stat"');
    expect(html).toContain('data-variant="filled"');
    expect(html).toMatch(
      /<dt[^>]*>Permit fee<\/dt><dd[^>]*>\$1,250\.00<\/dd><dd[^>]*>Per season<\/dd>/u
    );
  });

  it("forwards named file actions to native controls", () => {
    const preview = renderToStaticMarkup(
      createElement(AttachmentTrigger, { "aria-label": "Preview map.pdf" })
    );
    const download = renderToStaticMarkup(
      createElement(AttachmentTrigger, {
        "aria-label": "Download map.pdf",
        render: createElement("a", { href: "/map.pdf" }),
      })
    );
    const remove = renderToStaticMarkup(
      createElement(AttachmentAction, { "aria-label": "Remove map.pdf" })
    );
    expect(preview).toContain("<button");
    expect(preview).toContain('type="button"');
    expect(preview).toContain('aria-label="Preview map.pdf"');
    expect(download).toContain("<a ");
    expect(download).toContain('href="/map.pdf"');
    expect(download).not.toContain('type="button"');
    expect(remove).toContain("<button");
    expect(remove).toContain('aria-label="Remove map.pdf"');
  });
});

describe("Toast", () => {
  it("keeps queued order and replaces a promise toast without adding a second one", async () => {
    const queue = createToaster();
    const saved = queue.success("Saved");
    const promise = Promise.resolve("Delivered");
    const pending = queue.promise(promise, {
      loading: "Sending",
      success: (result) => result,
      error: "Failed",
    });
    expect(queue.toasts().map(({ id, type }) => [id, type])).toEqual([
      [pending, "loading"],
      [saved, "success"],
    ]);
    await promise;
    expect(queue.toasts().map(({ id, title }) => [id, title])).toEqual([
      [pending, "Delivered"],
      [saved, "Saved"],
    ]);
    queue.dismiss();
    expect(queue.toasts()).toHaveLength(0);
  });
});

describe("Data Table", () => {
  it("exposes only the primary sort and maps the current page from TanStack", () => {
    const helper = dataTableColumns<{ trail: string; miles: number }>();
    const columns = helper.columns([
      helper.accessor("trail", { header: "Trail" }),
      helper.accessor("miles", { header: "Miles" }),
    ]);
    function TrailTable() {
      const table = useDataTable({
        columns,
        data: [
          { trail: "Acadia", miles: 4 },
          { trail: "Denali", miles: 2 },
          { trail: "Zion", miles: 8 },
        ],
        initialState: {
          sorting: [
            { id: "miles", desc: true },
            { id: "trail", desc: false },
          ],
          pagination: { pageIndex: 2, pageSize: 1 },
        },
      });

      return createElement(
        "div",
        null,
        createElement(DataTable<{ trail: string; miles: number }>, { table }),
        createElement(DataTablePagination<{ trail: string; miles: number }>, {
          table,
        })
      );
    }
    const html = renderToStaticMarkup(createElement(TrailTable));
    expect(html.match(/aria-sort="/gu)).toHaveLength(1);
    expect(html).toMatch(/<th[^>]+aria-sort="descending"[^>]*>Miles<\/th>/u);
    expect(html).toMatch(/<td[^>]*>Denali<\/td>/u);
    expect(html).toContain("Page 3 of 3");
    expect(html).toMatch(
      /<button(?=[^>]*aria-label="Page 3")(?=[^>]*aria-current="page")/u
    );
    expect(html).toMatch(
      /<button(?=[^>]*aria-label="Go to next page")(?=[^>]*aria-disabled="true")/u
    );
  });

  it("keeps paging forward available without inventing a total", () => {
    type Trail = { name: string };
    function UnknownTotal() {
      const table = useDataTable<Trail>({
        columns: [],
        data: [],
        manualPagination: true,
        pageCount: -1,
        initialState: { pagination: { pageIndex: 2, pageSize: 10 } },
      });
      return createElement(DataTablePagination<Trail>, { table });
    }
    const html = renderToStaticMarkup(createElement(UnknownTotal));
    expect(html).toContain("Page 3</span>");
    expect(html).not.toContain('aria-label="Page 3"');
    expect(html).toMatch(
      /<button(?=[^>]*aria-label="Go to next page")(?![^>]*aria-disabled="true")/u
    );
  });
});
