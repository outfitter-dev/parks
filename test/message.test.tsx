import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Message } from "../packages/parks/src/components/message";
import { MessageComposer } from "../packages/parks/src/components/message-composer";

describe("Message participants", () => {
  it("renders the author once alongside caller metadata and actions", () => {
    const html = renderToStaticMarkup(
      <Message
        from="participant"
        author="John Muir"
        avatar={<span>JM</span>}
        metadata={<time dateTime="2026-12-15">Today</time>}
        actions={
          <button type="button" aria-pressed="true">
            Helpful
          </button>
        }
      >
        Meet at Yosemite.
      </Message>
    );
    expect(html.match(/John Muir/gu)).toHaveLength(1);
    expect(html).toContain('aria-hidden="true"');
    expect(html.toLowerCase()).toContain('datetime="2026-12-15"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Meet at Yosemite.");
    expect(html).not.toContain('data-slot="message-bubble"');
  });
});

describe("MessageComposer", () => {
  it("preserves a pending draft with a named read-only field and disabled submit", () => {
    const html = renderToStaticMarkup(
      <MessageComposer
        label="Reply"
        value="Keep this draft"
        onValueChange={() => {}}
        pending
      />
    );
    expect(html).toContain("Keep this draft");
    expect(html).toContain('aria-label="Reply"');
    expect(html).toContain('readOnly=""');
    expect(html).toContain('disabled=""');
    expect(html).toContain("Sending…");
  });
});
