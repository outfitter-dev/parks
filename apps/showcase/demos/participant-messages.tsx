"use client";

import { Avatar, AvatarFallback } from "@outfitter/parks/components/avatar";
import { Button } from "@outfitter/parks/components/button";
import { Message } from "@outfitter/parks/components/message";
import { MessageComposer } from "@outfitter/parks/components/message-composer";
import { useLayoutEffect, useRef, useState } from "react";

import { Specimen } from "./kit";

export function ParticipantMessagesDemo() {
  const [value, setValue] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [liked, setLiked] = useState(false);
  const mentionDraft = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const draft = mentionDraft.current;
    if (draft) {
      draft.focus();
      draft.setSelectionRange(draft.value.length, draft.value.length);
      mentionDraft.current = null;
    }
  }, [value]);
  return (
    <Specimen
      title="A conversation with participants"
      note="Author, time and reactions belong to each message. Add a mention, then send with the button or Command/Control + Enter."
      className="block max-w-lg"
    >
      <div className="flex flex-col gap-4">
        <Message
          from="participant"
          author="John Muir"
          avatar={
            <Avatar size="sm">
              <AvatarFallback>JM</AvatarFallback>
            </Avatar>
          }
          metadata={<time dateTime="2026-12-15T09:30:00">9:30 AM</time>}
          actions={
            <Button
              size="xs"
              variant="ghost"
              aria-pressed={liked}
              onClick={() => setLiked(!liked)}
            >
              {liked ? "Helpful · 1" : "Helpful"}
            </Button>
          }
        >
          Shall we meet at the Yosemite trailhead?
        </Message>
        {messages.map((text, index) => (
          <Message
            key={`${index}-${text}`}
            from="participant"
            author="Ansel Adams"
          >
            {text}
          </Message>
        ))}
        <MessageComposer
          label="Reply to participants"
          value={value}
          onValueChange={setValue}
          actions={
            <Button
              size="xs"
              variant="ghost"
              onClick={(event) => {
                mentionDraft.current =
                  event.currentTarget
                    .closest("form")
                    ?.querySelector("textarea") ?? null;
                setValue(
                  (text) =>
                    `${text}${text && !text.endsWith(" ") ? " " : ""}@John Muir `
                );
              }}
            >
              Mention John Muir
            </Button>
          }
          onSubmit={(event) => {
            event.preventDefault();
            setMessages((items) => [...items, value]);
            setValue("");
          }}
        >
          <span role="status" className="text-muted-foreground text-sm">
            {messages.length > 0 ? "Reply sent." : ""}
          </span>
        </MessageComposer>
      </div>
    </Specimen>
  );
}
