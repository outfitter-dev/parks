"use client";

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@outfitter/parks/components/questionnaire";
import { useState } from "react";
import type { ComponentType, ReactNode } from "react";

const channelChoices = [
  {
    value: "outfitter",
    label: "#outfitter",
    description: "Everything, for anyone following along.",
  },
  {
    value: "toolkit",
    label: "#toolkit",
    description: "Shared trails: Zion, Denali, Acadia.",
  },
  {
    value: "signals",
    label: "#signals",
    description: "Alerts and automated notices only.",
  },
];

const eventChoices = [
  { value: "pr-review", label: "A review on its pull request" },
  { value: "ci-failed", label: "A failed check" },
  { value: "mention", label: "A mention in a thread" },
];

type WalkthroughChoiceProps = {
  group: "channel" | "events";
  value: string;
  label: string;
  children?: ReactNode;
};

function WalkthroughChoice({ value, label, children }: WalkthroughChoiceProps) {
  return (
    <QuestionnaireChoice value={value}>
      {label}
      {children}
    </QuestionnaireChoice>
  );
}

function QuestionnaireWalkthrough({
  Choice = WalkthroughChoice,
  actionPrefix,
}: {
  Choice?: ComponentType<WalkthroughChoiceProps>;
  actionPrefix?: string;
}) {
  const [submitted, setSubmitted] = useState("");
  const actionLabel = (label: string) =>
    actionPrefix ? `${actionPrefix} ${label}` : undefined;

  return (
    <>
      <Questionnaire
        shortcuts="letters"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSubmitted(
            [...data.entries()]
              .map(([key, value]) => `${key}=${String(value)}`)
              .join(", ")
          );
        }}
      >
        <QuestionnaireProgress />
        <QuestionnaireItem name="channel" required>
          <QuestionnaireTitle>
            Where should Bartram post its run summaries?
          </QuestionnaireTitle>
          <QuestionnaireChoices>
            {channelChoices.map(({ value, label, description }) => (
              <Choice key={value} group="channel" value={value} label={label}>
                <QuestionnaireChoiceDescription>
                  {description}
                </QuestionnaireChoiceDescription>
              </Choice>
            ))}
          </QuestionnaireChoices>
        </QuestionnaireItem>
        <QuestionnaireItem name="events" multiple>
          <QuestionnaireTitle>Which events should wake it?</QuestionnaireTitle>
          <QuestionnaireDescription>
            Pick any that apply.
          </QuestionnaireDescription>
          <QuestionnaireChoices>
            {eventChoices.map(({ value, label }) => (
              <Choice key={value} group="events" value={value} label={label} />
            ))}
          </QuestionnaireChoices>
        </QuestionnaireItem>
        <QuestionnaireItem name="note">
          <QuestionnaireTitle>Anything it should know?</QuestionnaireTitle>
          <QuestionnaireInput
            aria-label="Optional note"
            placeholder="Optional"
          />
        </QuestionnaireItem>
        <QuestionnaireActions>
          <QuestionnairePrevious aria-label={actionLabel("Previous")} />
          <QuestionnaireSkip aria-label={actionLabel("Skip")} />
          <QuestionnaireNext aria-label={actionLabel("Next")} />
          <QuestionnaireSubmit aria-label={actionLabel("Save")} allowBlank>
            Save
          </QuestionnaireSubmit>
        </QuestionnaireActions>
      </Questionnaire>
      {submitted && (
        <p
          role="status"
          className="text-muted-foreground mt-3 font-mono text-xs"
        >
          {submitted}
        </p>
      )}
    </>
  );
}

export { QuestionnaireWalkthrough };
export type { WalkthroughChoiceProps };
