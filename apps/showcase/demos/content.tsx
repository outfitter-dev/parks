"use client";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@outfitter/parks/components/attachment";
import { Button } from "@outfitter/parks/components/button";
import { Message } from "@outfitter/parks/components/message";
import { Prose } from "@outfitter/parks/components/prose";
import {
  Questionnaire,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireItem,
  QuestionnaireTitle,
} from "@outfitter/parks/components/questionnaire";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@outfitter/parks/components/resizable";
import { Spinner } from "@outfitter/parks/components/spinner";
import { Trace, TraceStep } from "@outfitter/parks/components/trace";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { CodeSquareIcon } from "@solar-icons/react/linear/code-square";
import { DangerTriangleIcon } from "@solar-icons/react/linear/danger-triangle";
import { DocumentTextIcon } from "@solar-icons/react/linear/document-text";
import { GalleryIcon } from "@solar-icons/react/linear/gallery";
import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { RefreshIcon } from "@solar-icons/react/linear/refresh";
import { UploadMinimalisticIcon } from "@solar-icons/react/linear/upload-minimalistic";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Specimen } from "./kit";
import { QuestionnaireWalkthrough } from "./questionnaire-walkthrough";

export function AttachmentDemo() {
  const file = "routing-v12.md";
  const failedFile = "trace.har";
  const [removed, setRemoved] = useState(false);
  const [retryState, setRetryState] = useState<"error" | "uploading" | "done">(
    "error"
  );
  const [feedback, setFeedback] = useState("");
  const retrying = retryState === "uploading";

  useEffect(() => {
    if (!retrying) {
      return;
    }
    const upload = setTimeout(() => {
      setRetryState("done");
      setFeedback(`Uploaded ${failedFile}`);
    }, 800);
    return () => clearTimeout(upload);
  }, [failedFile, retrying]);

  return (
    <>
      <Specimen
        title="States"
        note="A file on its way into a thread. Uploading and processing shimmer the name; an error takes the destructive tone and offers a retry."
      >
        {!removed && (
          <Attachment state="done">
            <AttachmentMedia>
              <DocumentTextIcon />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{file}</AttachmentTitle>
              <AttachmentDescription>4.2 KB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentTrigger
              aria-label={`Preview ${file}`}
              onClick={() => setFeedback(`Previewing ${file}`)}
            />
            <AttachmentActions>
              <AttachmentAction
                aria-label={`Remove ${file}`}
                onClick={() => {
                  setRemoved(true);
                  setFeedback(`Removed ${file}`);
                }}
              >
                <CloseIcon />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        )}
        <Attachment state="uploading">
          <AttachmentMedia>
            <Spinner />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>board-export.csv</AttachmentTitle>
            <AttachmentDescription>Uploading · 62%</AttachmentDescription>
          </AttachmentContent>
        </Attachment>
        <Attachment state={retryState} aria-busy={retrying}>
          <AttachmentMedia>
            {retrying ? (
              <Spinner />
            ) : retryState === "done" ? (
              <DocumentTextIcon />
            ) : (
              <DangerTriangleIcon />
            )}
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{failedFile}</AttachmentTitle>
            <AttachmentDescription>
              {retrying
                ? "Retrying upload"
                : retryState === "done"
                  ? "Upload complete"
                  : "Upload interrupted"}
            </AttachmentDescription>
          </AttachmentContent>
          {retryState !== "done" && (
            <AttachmentActions>
              <AttachmentAction
                aria-label={`Retry ${failedFile}`}
                disabled={retrying}
                onClick={() => {
                  setRetryState("uploading");
                  setFeedback(`Retrying ${failedFile}`);
                }}
              >
                <RefreshIcon />
              </AttachmentAction>
            </AttachmentActions>
          )}
        </Attachment>
        <Attachment state="idle">
          <AttachmentMedia>
            <UploadMinimalisticIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>Drop a file</AttachmentTitle>
            <AttachmentDescription>Up to 25 MB</AttachmentDescription>
          </AttachmentContent>
        </Attachment>
        <p role="status" className="text-muted-foreground w-full text-sm">
          {feedback}
        </p>
      </Specimen>
      <Specimen
        title="Group"
        note="A row of attachments scrolls sideways and fades at its edges."
        className="block"
      >
        <AttachmentGroup>
          {[
            "screenshot-1.png",
            "screenshot-2.png",
            "screenshot-3.png",
            "run-4810.log",
            "notes.md",
          ].map((name) => (
            <Attachment key={name} size="sm">
              <AttachmentMedia>
                {name.endsWith(".png") ? <GalleryIcon /> : <DocumentTextIcon />}
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{name}</AttachmentTitle>
              </AttachmentContent>
            </Attachment>
          ))}
        </AttachmentGroup>
      </Specimen>
    </>
  );
}

export function TraceDemo() {
  const [finished, setFinished] = useState(false);
  return (
    <Specimen
      title="Tool steps in a thread"
      note="A message per turn: yours in a bubble, the agent's as plain content. Inside it, a trace lists what the agent did, one line per step. A running step shows the spinner, a failed step takes the destructive tone, and a step with output opens to show it."
      className="block max-w-lg"
    >
      <div className="flex flex-col gap-4">
        <Message from="you">Make the ask route plural like the others.</Message>
        <Message from="agent" author="Mardy">
          <Trace>
            <TraceStep
              icon={<MagnifierIcon />}
              title="Searched for /v1/ask"
              detail="3 results"
            />
            <TraceStep
              icon={<PenIcon />}
              title="Edited src/http/routes.ts"
              detail="+2 −1"
              defaultOpen
            >
              Renamed the route to /v1/asks and kept /v1/ask as an alias.
            </TraceStep>
            <TraceStep
              icon={<CodeSquareIcon />}
              title="Ran bun run test routes"
              detail="1 failed"
              status="failed"
            >
              routes.test.ts › keeps the old name: expected 200, got 404.
            </TraceStep>
            <TraceStep
              icon={<PenIcon />}
              title="Adding the deprecation header"
              detail={finished ? "1 route updated" : undefined}
              status={finished ? "done" : "running"}
            >
              {finished
                ? "Added the deprecation header to the old route."
                : "Waiting for the route update."}
            </TraceStep>
          </Trace>
        </Message>
        <Button
          variant="outline"
          className="self-start"
          onClick={() => setFinished(!finished)}
        >
          {finished ? "Reset trace update" : "Finish trace update"}
        </Button>
      </div>
    </Specimen>
  );
}

export function ResizableDemo() {
  return (
    <>
      <Specimen
        title="Panels"
        note="Drag the handle, or focus it and use the arrow keys."
        className="block"
      >
        <ResizablePanelGroup
          orientation="horizontal"
          className="min-h-48 rounded-lg border"
        >
          <ResizablePanel defaultSize="30" minSize="20">
            <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-sm">
              Threads
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize="70">
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel defaultSize="65">
                <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-sm">
                  Thread
                </div>
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize="35">
                <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-sm">
                  Composer
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </Specimen>
      <Specimen
        title="Plain handle"
        note="Without the grip, the handle is just the 1px rule."
        className="block"
      >
        <ResizablePanelGroup
          orientation="horizontal"
          className="min-h-24 rounded-lg border"
        >
          <ResizablePanel defaultSize="50">
            <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-sm">
              Before
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="50">
            <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-sm">
              After
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </Specimen>
    </>
  );
}

export function QuestionnaireDemo() {
  return (
    <>
      <p className="mb-4">
        See when a choice should take effect in{" "}
        <Link
          className="underline underline-offset-2"
          href="/patterns/answer-question"
        >
          Answer a question
        </Link>
        .
      </p>
      <Specimen
        title="Walkthrough"
        note="One question at a time. Press a letter to pick a choice, Enter to move on, and the arrow keys to move between choices."
        className="block max-w-lg"
      >
        <QuestionnaireWalkthrough />
      </Specimen>
      <Specimen
        title="Indicators"
        note="Without shortcuts or marks, a choice leads with a radio, or a checkbox when the question takes several answers."
        className="grid max-w-3xl gap-6 sm:grid-cols-2"
      >
        <Questionnaire>
          <QuestionnaireItem name="runner">
            <QuestionnaireTitle>Which runner image?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="ubuntu-24" defaultChecked>
                ubuntu-24
              </QuestionnaireChoice>
              <QuestionnaireChoice value="ubuntu-22">
                ubuntu-22
              </QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
        </Questionnaire>
        <Questionnaire>
          <QuestionnaireItem name="notify" multiple>
            <QuestionnaireTitle>Who should hear about it?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="muir" defaultChecked>
                Muir
              </QuestionnaireChoice>
              <QuestionnaireChoice value="mardy">Mardy</QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
        </Questionnaire>
      </Specimen>
      <Specimen
        title="Marks"
        note="A choice can lead with its own mark on a tone instead of the letter or the radio."
        className="block max-w-lg"
      >
        <Questionnaire>
          <QuestionnaireItem name="merge">
            <QuestionnaireTitle>
              Merge sequoia#47 once checks pass?
            </QuestionnaireTitle>
            <QuestionnaireChoices className="grid-cols-2">
              <QuestionnaireChoice value="yes" mark="Y" tone="success">
                Yes, merge it
              </QuestionnaireChoice>
              <QuestionnaireChoice value="no" mark="N" tone="destructive">
                No, hold it
              </QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
        </Questionnaire>
      </Specimen>
    </>
  );
}

export function ProseDemo() {
  return (
    <Specimen
      title="Rendered Markdown"
      note="Prose styles plain HTML, such as rendered Markdown, after shadcn's Typography. Use it for long-form text, never for app UI."
      className="block"
    >
      <Prose className="max-w-2xl">
        <h2>Routing v12</h2>
        <p>
          Routing decides which agent hears about which event. Version 12 moves
          pull request reviews to the agent that opened the pull request, and
          sends failed checks to <a href="#routing">#signals</a> as well.
        </p>
        <h3>What changes</h3>
        <ul>
          <li>Reviews go to the author agent, not the whole channel.</li>
          <li>
            Failed checks post to <code>#signals</code>, with the run attached.
          </li>
          <li>Quiet hours now apply to digests too.</li>
        </ul>
        <blockquote>
          If an agent is muted, its events queue and arrive as one digest when
          it is unmuted.
        </blockquote>
        <h3>Rolling back</h3>
        <ol>
          <li>Open Admin and elevate.</li>
          <li>
            Pick version 11 and press <kbd>Restore</kbd>.
          </li>
        </ol>
        <pre>
          <code>{`sequoia routing restore --version 11`}</code>
        </pre>
        <hr />
        <p>
          <strong>Note:</strong> restoring keeps version 12 in history, so you
          can return to it.
        </p>
      </Prose>
      <div className="mt-6 max-w-sm rounded-lg border p-3">
        <Prose size="sm">
          <h3>Small size</h3>
          <p>A tighter rhythm for prose inside cards, bubbles and panels.</p>
          <ul>
            <li>Smaller headings</li>
            <li>Less space between blocks</li>
          </ul>
        </Prose>
      </div>
    </Specimen>
  );
}
