"use client";

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@outfitter/parks/components/attachment";
import { Avatar, AvatarFallback } from "@outfitter/parks/components/avatar";
import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "@outfitter/parks/components/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemMeta,
  ItemTarget,
  ItemTitle,
} from "@outfitter/parks/components/item";
import { Prose } from "@outfitter/parks/components/prose";
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderDescription,
  SectionHeaderLead,
  SectionHeaderMeta,
  SectionHeaderTitle,
} from "@outfitter/parks/components/section-header";
import { Separator } from "@outfitter/parks/components/separator";
import { StatusDot } from "@outfitter/parks/components/status-dot";
import { ArchiveIcon as ArchiveBold } from "@solar-icons/react/bold/archive";
import { InboxIcon as InboxBold } from "@solar-icons/react/bold/inbox";
import { SendSquareIcon as SendBold } from "@solar-icons/react/bold/send-square";
import { StarIcon as StarBold } from "@solar-icons/react/bold/star";
import { ArchiveIcon } from "@solar-icons/react/linear/archive";
import { DocumentTextIcon } from "@solar-icons/react/linear/document-text";
import { GalleryIcon } from "@solar-icons/react/linear/gallery";
import { InboxIcon } from "@solar-icons/react/linear/inbox";
import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import { PaperclipIcon } from "@solar-icons/react/linear/paperclip";
import { ReplyIcon } from "@solar-icons/react/linear/reply";
import { SendSquareIcon } from "@solar-icons/react/linear/send-square";
import { StarIcon } from "@solar-icons/react/linear/star";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { useState } from "react";

import { AppFrame } from "../app-frame";
import type { AppNavigation } from "../app-sidebar";
import { Viewport } from "../kit";

const navigation = {
  name: "Ranger Desk",
  mark: "R",
  items: [
    {
      id: "inbox",
      label: "Inbox",
      icon: InboxIcon,
      solid: InboxBold,
      count: 3,
    },
    { id: "starred", label: "Starred", icon: StarIcon, solid: StarBold },
    { id: "sent", label: "Sent", icon: SendSquareIcon, solid: SendBold },
    { id: "archive", label: "Archive", icon: ArchiveIcon, solid: ArchiveBold },
  ],
  account: "Gertrude Bell",
} satisfies AppNavigation;

type Thread = {
  id: string;
  from: string;
  initials: string;
  subject: string;
  preview: string;
  time: string;
  unread?: boolean;
  label?: string;
  body: string[];
  files?: { name: string; size: string; kind: "image" | "document" }[];
};

const threads: Thread[] = [
  {
    id: "rockfall",
    from: "Matthew Henson",
    initials: "MH",
    subject: "Rockfall on the Angels Landing chains",
    preview:
      "Two hikers reported loose rock past the second anchor this morning…",
    time: "9:41",
    unread: true,
    label: "Trail report",
    body: [
      "Hi rangers,",
      "Two hikers stopped me at Scout Lookout this morning to say there is loose rock just past the second chain anchor. I went up to look: a slab about the size of a backpack has shifted and the rock under the third bolt is cracked.",
      "I put a cone at the start of the chains and asked people to wait. Photos and the GPS point are attached. Could someone from the trail crew check it before the afternoon permits go up?",
      "Thanks, Matthew",
    ],
    files: [
      { name: "anchor-2.jpg", size: "2.4 MB", kind: "image" },
      { name: "location.gpx", size: "3 KB", kind: "document" },
    ],
  },
  {
    id: "permit",
    from: "Isabella Bird",
    initials: "IB",
    subject: "Permit change for a group of six",
    preview:
      "We booked for four but two friends can now join. Is it possible to…",
    time: "8:12",
    unread: true,
    body: [
      "Hello,",
      "We booked a West Rim permit for four people on the 18th, but two friends can now join us. Is it possible to change the group size to six, or do they need a separate permit?",
      "Thank you, Isabella",
    ],
  },
  {
    id: "lost",
    from: "Mary Kingsley",
    initials: "MK",
    subject: "Lost and found: blue daypack",
    preview: "Left it at the Emerald Pools trailhead around noon yesterday…",
    time: "Yesterday",
    unread: true,
    body: [
      "Hi,",
      "I left a blue 28 litre daypack at the Emerald Pools trailhead around noon yesterday. It has a red water bottle in the side pocket. Has anyone handed it in?",
      "Mary",
    ],
  },
  {
    id: "volunteer",
    from: "Enos Mills",
    initials: "EM",
    subject: "Volunteer trail crew, November",
    preview:
      "Thanks for signing up. Here is the schedule for the first weekend…",
    time: "Mon",
    body: [
      "Thanks for signing up for the November trail crew.",
      "The first weekend starts at 8 at the Grotto. We will clear drainage on the Kayenta Trail. Bring gloves, water and a lunch; tools are provided.",
      "Enos",
    ],
  },
  {
    id: "photos",
    from: "Ynes Mexia",
    initials: "YM",
    subject: "Wildflower survey photos",
    preview:
      "Attached are the plots from the east meadow, plus two I could not…",
    time: "Sun",
    body: [
      "Attached are the plots from the east meadow, plus two I could not identify. I think one is a late globemallow.",
      "Ynes",
    ],
    files: [{ name: "meadow-plots.jpg", size: "5.1 MB", kind: "image" }],
  },
];

function ThreadList({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <MagnifierIcon />
        </InputGroupAddon>
        <InputGroupInput placeholder="Search mail" aria-label="Search mail" />
      </InputGroup>
      <ItemGroup variant="list" render={<ul />} aria-label="Threads">
        {threads.map((thread) => (
          <Item
            key={thread.id}
            size="sm"
            selected={thread.id === selected}
            render={<li />}
          >
            <ItemMedia>
              {thread.unread ? (
                <StatusDot tone="info" label="Unread" />
              ) : (
                <StatusDot tone="neutral" label="Read" />
              )}
            </ItemMedia>
            <ItemContent>
              <ItemTitle>
                <ItemTarget
                  stretch
                  aria-label={`${thread.from}: ${thread.subject}`}
                  aria-pressed={thread.id === selected}
                  onClick={() => onSelect(thread.id)}
                >
                  {thread.from}
                </ItemTarget>
              </ItemTitle>
              <ItemDescription emphasis={thread.unread ? "strong" : undefined}>
                {thread.subject}
              </ItemDescription>
              <ItemDescription>{thread.preview}</ItemDescription>
            </ItemContent>
            <ItemMeta>{thread.time}</ItemMeta>
          </Item>
        ))}
      </ItemGroup>
    </div>
  );
}

function Reader({
  thread,
  draft,
  onDraft,
}: {
  thread: Thread;
  draft: string;
  onDraft: (value: string) => void;
}) {
  return (
    <article className="flex min-w-0 flex-col gap-5">
      <SectionHeader size="lg">
        <SectionHeaderTitle>
          {thread.subject}
          {thread.label ? <Badge tone="warning">{thread.label}</Badge> : null}
        </SectionHeaderTitle>
        <SectionHeaderAction>
          <Button variant="ghost" size="icon-sm" aria-label="Archive">
            <ArchiveIcon />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Delete">
            <TrashBinTrashIcon />
          </Button>
        </SectionHeaderAction>
      </SectionHeader>
      <SectionHeader>
        <SectionHeaderLead>
          <Avatar>
            <AvatarFallback>{thread.initials}</AvatarFallback>
          </Avatar>
        </SectionHeaderLead>
        <SectionHeaderTitle render={<span />}>{thread.from}</SectionHeaderTitle>
        <SectionHeaderDescription>
          To the Zion ranger desk
        </SectionHeaderDescription>
        <SectionHeaderMeta>{thread.time}</SectionHeaderMeta>
      </SectionHeader>
      <Prose>
        {thread.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Prose>
      {thread.files ? (
        <AttachmentGroup>
          {thread.files.map((file) => (
            <Attachment key={file.name} state="done" size="sm">
              <AttachmentMedia>
                {file.kind === "image" ? <GalleryIcon /> : <DocumentTextIcon />}
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{file.name}</AttachmentTitle>
                <AttachmentDescription>{file.size}</AttachmentDescription>
              </AttachmentContent>
            </Attachment>
          ))}
        </AttachmentGroup>
      ) : null}
      <Separator />
      <InputGroup>
        <InputGroupTextarea
          rows={3}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          aria-label="Reply"
          placeholder={`Reply to ${thread.from}`}
        />
        <InputGroupAddon align="block-end">
          <InputGroupButton size="icon-sm" aria-label="Attach a file">
            <PaperclipIcon />
          </InputGroupButton>
          <InputGroupButton variant="solid" size="sm" className="ml-auto">
            <ReplyIcon data-icon="inline-start" />
            Send reply
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </article>
  );
}

/** A support inbox: a thread list with unread rows beside the open message and a reply box. */
export function InboxExample() {
  const [selected, setSelected] = useState("rockfall");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const thread = threads.find((item) => item.id === selected) ?? threads[0];
  if (!thread) {
    return null;
  }
  return (
    <Viewport>
      <AppFrame navigation={navigation} place="inbox" title="Inbox">
        <div className="grid gap-6 px-4 py-6 @4xl:grid-cols-[--spacing(88)_1fr]">
          <ThreadList selected={selected} onSelect={setSelected} />
          <Reader
            thread={thread}
            draft={drafts[thread.id] ?? ""}
            onDraft={(value) =>
              setDrafts((previous) => ({ ...previous, [thread.id]: value }))
            }
          />
        </div>
      </AppFrame>
    </Viewport>
  );
}
