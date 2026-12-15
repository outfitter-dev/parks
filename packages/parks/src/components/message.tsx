/*
 * Message: one turn in a conversation. Your turns sit at the end of the line
 * in a muted bubble; an agent's turn reads as plain content at full width,
 * so its steps, code and asks are not boxed twice. `author` names the
 * speaker for screen readers.
 */

import type * as React from "react";

import { cnState } from "#lib/utils";

type MessageProps = React.ComponentProps<"div"> & {
  from: "you" | "agent" | "participant";
  avatar?: React.ReactNode;
  metadata?: React.ReactNode;
  actions?: React.ReactNode;
  author?: string;
};

function Message({
  from,
  author,
  avatar,
  metadata,
  actions,
  className,
  children,
  ...props
}: MessageProps) {
  const speaker =
    author ?? { you: "You", participant: "Participant", agent: "Agent" }[from];
  let content: React.ReactNode = null;
  if (from === "you") {
    content = (
      <div
        data-slot="message-bubble"
        className="bg-muted text-foreground max-w-[80%] rounded-xl px-3.5 py-2"
      >
        {children}
      </div>
    );
  } else if (from === "agent") {
    content = children;
  }
  return (
    <div
      data-slot="message"
      data-from={from}
      className={cnState(
        "flex min-w-0 flex-col gap-2",
        from === "you" && "items-end",
        from === "participant" && "wrap-anywhere",
        className
      )}
      {...props}
    >
      {from === "participant" ? (
        <div className="flex min-w-0 items-start gap-2">
          {avatar && <div aria-hidden="true">{avatar}</div>}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
              <span className="font-medium">{speaker}</span>
              <span className="text-muted-foreground text-xs">{metadata}</span>
            </div>
            <div data-slot="message-content" className="whitespace-pre-wrap">
              {children}
            </div>
            {actions && <div className="flex flex-wrap gap-1">{actions}</div>}
          </div>
        </div>
      ) : (
        <span className="sr-only">{speaker} said:</span>
      )}
      {content}
    </div>
  );
}

export { Message };
export type { MessageProps };
