"use client";

import { Button } from "@outfitter/parks/components/button";
import { Prose } from "@outfitter/parks/components/prose";
import { QuestionnaireForm } from "@outfitter/parks/components/questionnaire";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import Link from "next/link";
import { useRef, useState } from "react";

import { Specimen } from "../kit";

const options = [
  {
    label: "Acadia",
    detail: "A compact route between shoreline and summit.",
  },
  {
    label: "Glacier",
    detail: "A longer route through alpine terrain.",
  },
  {
    label: "Yosemite",
    detail: "A familiar route through the valley.",
  },
] as const;

function AnswerEditor() {
  const [answer, setAnswer] = useState<string[]>([]);
  const [layout, setLayout] = useState<"stacked" | "tray">("stacked");
  const choices = useRef<HTMLDivElement>(null);

  function reset() {
    setAnswer([]);
    choices.current
      ?.querySelector<HTMLInputElement>(
        '[data-slot="questionnaire-choice-input"]'
      )
      ?.focus();
  }

  return (
    <div className="grid w-full min-w-0 gap-4">
      <p className="wrap-anywhere">
        Recorded answer: <strong>{answer[0] ?? "None yet"}</strong>
      </p>
      <div ref={choices}>
        <QuestionnaireForm
          name="field-study-park"
          question="Where should the field study begin?"
          options={options}
          shortcuts="letters"
          layout={layout}
          value={answer}
          onPick={setAnswer}
          hint={
            answer.length > 0
              ? "Recorded now. Pick another option to replace this answer."
              : "Pick an option to answer now."
          }
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Example layout</span>
          <ToggleGroup
            aria-label="Example layout"
            size="sm"
            value={[layout]}
            onValueChange={(next) => {
              if (next[0] === "stacked" || next[0] === "tray") {
                setLayout(next[0]);
              }
            }}
          >
            <ToggleGroupItem value="stacked">Stacked</ToggleGroupItem>
            <ToggleGroupItem value="tray">Tray</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={answer.length === 0}
          onClick={reset}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

export function AnswerQuestionPattern() {
  return (
    <div className="max-w-2xl max-md:pb-16">
      <Specimen
        title="Choose a field study"
        note="Choosing records the answer immediately. Reset starts the example over."
      >
        <AnswerEditor />
      </Specimen>
      <Prose>
        <h2>When to answer immediately</h2>
        <p>
          Use immediate selection for one answer that is easy to revise. Keep a
          written reply as a draft until Send, and confirm a consequential
          decision before recording it.
        </p>
        <h2>What changes</h2>
        <p>
          Choosing an option records it as the current answer. Choosing another
          replaces it. The stacked and tray layouts present the same answer, so
          switching between them does not reset the state.
        </p>
        <p>
          A remote write can still be pending or fail. Keep showing the last
          confirmed answer while a replacement is pending. If it fails, restore
          that answer and offer the replacement again.
        </p>
        <h2>Who owns the change</h2>
        <p>
          QuestionnaireForm owns the choice interaction and reports each pick. A
          queue owns which question is open. The app owns the recorded answer,
          request state and recovery from a failed write.
        </p>
        <h2>Check the result</h2>
        <ol>
          <li>Choose Glacier and check that it becomes the recorded answer.</li>
          <li>
            With Glacier focused, press the up arrow. Acadia should replace it.
          </li>
          <li>
            Switch to Tray and check that Acadia remains selected, then choose
            Reset to clear the answer.
          </li>
        </ol>
        <h2>Related examples</h2>
        <p>
          See the component in{" "}
          <Link href="/components/questionnaire">Questionnaire</Link> and a
          queue of questions in{" "}
          <Link href="/compositions/needs-you">Needs you</Link>.
        </p>
      </Prose>
    </div>
  );
}
