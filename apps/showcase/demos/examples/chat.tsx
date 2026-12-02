"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@outfitter/parks/components/input-group";
import { Message } from "@outfitter/parks/components/message";
import { Prose } from "@outfitter/parks/components/prose";
import { Trace, TraceStep } from "@outfitter/parks/components/trace";
import { ArrowUpIcon } from "@solar-icons/react/bold/arrow-up";
import { ChatRoundLineIcon as ChatRoundLineBold } from "@solar-icons/react/bold/chat-round-line";
import { PenNewSquareIcon } from "@solar-icons/react/bold/pen-new-square";
import { ChatRoundLineIcon } from "@solar-icons/react/linear/chat-round-line";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { DislikeIcon } from "@solar-icons/react/linear/dislike";
import { GlobalIcon } from "@solar-icons/react/linear/global";
import { LikeIcon } from "@solar-icons/react/linear/like";
import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import { MicrophoneIcon } from "@solar-icons/react/linear/microphone";
import { PaperclipIcon } from "@solar-icons/react/linear/paperclip";
import { RefreshIcon } from "@solar-icons/react/linear/refresh";
import { StarsIcon } from "@solar-icons/react/linear/stars";

import { AppFrame } from "../app-frame";
import type { AppNavigation } from "../app-sidebar";
import { Viewport } from "../kit";
import { CodeBlock } from "../surfaces/parts";

const chats = [
  { id: "loop", label: "Plan a three-day Zion loop" },
  { id: "filter", label: "Compare water filters" },
  { id: "muir", label: "Summarise John Muir's letters" },
  { id: "permits", label: "Wilderness permit dates" },
  { id: "packing", label: "Packing list for shoulder season" },
];

const navigation = {
  name: "Cairn",
  mark: "C",
  items: chats.map((chat) => ({
    ...chat,
    icon: ChatRoundLineIcon,
    solid: ChatRoundLineBold,
  })),
  account: "Isabella Bird",
} satisfies AppNavigation;

const sources = ["nps.gov", "zionguide.example", "trailnotes.example"];

const elevation = `const days = [
  { day: 1, miles: 8.2, gain: 1450 },
  { day: 2, miles: 11.6, gain: 2310 },
  { day: 3, miles: 6.9, gain: 620 },
];

const total = days.reduce((sum, d) => sum + d.gain, 0);
// 4380 ft of climbing over 26.7 miles`;

const suggestions = [
  "Swap day 2 for a rest day",
  "What if the Narrows is closed?",
  "Make a gear list for this",
];

function Answer() {
  return (
    <>
      <Trace>
        <TraceStep
          icon={<MagnifierIcon />}
          title="Searched trail conditions"
          detail="3 sources"
        />
        <TraceStep
          icon={<StarsIcon />}
          title="Worked out daily mileage"
          detail="4 s"
        />
      </Trace>
      <Prose>
        <p>
          Here is a loop that keeps each day under 12 miles and saves the
          hardest climb for when your legs are fresh.
        </p>
        <h3>Day 1: Watchman and the river</h3>
        <p>
          Start at the visitor centre, climb the Watchman Trail for the view
          over Springdale, then follow the Pa’rus Trail along the river to camp.
        </p>
        <h3>Day 2: West Rim</h3>
        <p>
          The long day. Take the first shuttle to the Grotto, go up Walter’s
          Wiggles to Scout Lookout and on along the West Rim. Carry three
          litres; there is no reliable water above the lookout in late season.
        </p>
        <h3>Day 3: Riverside Walk</h3>
        <p>
          An easy finish. Walk to the mouth of the Narrows and wade as far as
          the flow allows.
        </p>
        <ul>
          <li>
            Book the <strong>West Rim</strong> wilderness permit, which opens on
            the 5th of the month before.
          </li>
          <li>
            Check the flow rate before the Narrows; above 150 CFS it closes.
          </li>
        </ul>
        <p>The climbing adds up like this:</p>
      </Prose>
      <CodeBlock code={elevation} label="elevation.ts" language="ts" />
      <div className="flex flex-wrap items-center gap-1.5">
        {sources.map((source) => (
          <Badge key={source} variant="outline" icon={<GlobalIcon />}>
            {source}
          </Badge>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" aria-label="Copy">
          <CopyIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Good answer">
          <LikeIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Bad answer">
          <DislikeIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Try again">
          <RefreshIcon />
        </Button>
      </div>
    </>
  );
}

function Composer() {
  return (
    <InputGroup>
      <InputGroupTextarea
        rows={2}
        aria-label="Message"
        placeholder="Ask anything"
      />
      <InputGroupAddon align="block-end">
        <InputGroupButton size="icon-sm" aria-label="Attach a file">
          <PaperclipIcon />
        </InputGroupButton>
        <InputGroupButton size="icon-sm" aria-label="Search the web">
          <GlobalIcon />
        </InputGroupButton>
        <InputGroupButton size="icon-sm" aria-label="Dictate">
          <MicrophoneIcon />
        </InputGroupButton>
        <InputGroupButton
          variant="solid"
          size="icon-sm"
          aria-label="Send"
          className="ml-auto"
        >
          <ArrowUpIcon />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

/** A consumer AI chat: history in the sidebar, a reasoned answer, sources and a composer. */
export function ChatExample() {
  return (
    <Viewport>
      <AppFrame
        navigation={navigation}
        place="loop"
        title="Plan a three-day Zion loop"
        actions={
          <Button variant="ghost" size="icon-sm" aria-label="New chat">
            <PenNewSquareIcon />
          </Button>
        }
      >
        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-6 px-4 py-6">
          <Message from="you">
            I have three days in Zion in late October. Can you plan a loop that
            gets the big views without any single day over 12 miles?
          </Message>
          <Message from="agent" author="Cairn">
            <Answer />
          </Message>
          <div className="bg-background sticky bottom-0 mt-auto flex flex-col gap-2 pt-2">
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <Button key={suggestion} variant="secondary" size="sm">
                  {suggestion}
                </Button>
              ))}
            </div>
            <Composer />
          </div>
        </div>
      </AppFrame>
    </Viewport>
  );
}
