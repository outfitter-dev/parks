"use client";

import { Button } from "@outfitter/parks/components/button";
import { QuestionnaireChoice } from "@outfitter/parks/components/questionnaire";
import { definePrimitive, dispatch } from "@ui-sdk/core";
import type { ChangeDetails } from "@ui-sdk/core";
import { createAgent } from "@ui-sdk/react/agent";
import type { AgentStep } from "@ui-sdk/react/agent";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { createContext, useContext, useState } from "react";
import type { ComponentPropsWithRef } from "react";

import { QuestionnaireWalkthrough } from "../../../demos/questionnaire-walkthrough";
import type { WalkthroughChoiceProps } from "../../../demos/questionnaire-walkthrough";

type Agent = ReturnType<typeof createAgent>;
type Choose = (
  group: WalkthroughChoiceProps["group"],
  value: string,
  checked: boolean
) => void;
type FixtureChoiceOptions = {
  onChoose: (value: undefined, details: ChangeDetails<"choose">) => void;
};

const choicePrimitive = definePrimitive({
  name: "questionnaire-fixture-choice",
  options: { onChoose: "callback" },
  state: (_options: FixtureChoiceOptions) => ({}),
  api: (context) => ({
    choose: () =>
      dispatch(context, "onChoose", undefined, { reason: "choose" }),
  }),
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ["choose"] },
});
const actionPrefix = "Fixture";
const actionLabels = new Set(
  ["Previous", "Skip", "Next", "Save"].map(
    (label) => `${actionPrefix} ${label}`
  )
);
const allowedChoices = new Set([
  "#outfitter",
  "#toolkit",
  "A review on its pull request",
  "A failed check",
]);
const deniedChoice = "#signals";
const choose = (ref: string): AgentStep => ({ ref, action: "choose" });
const press = (label: string): AgentStep => ({
  ref: `${actionPrefix} ${label}`,
  action: "press",
});
const walkthrough = [
  choose("#outfitter"),
  press("Next"),
  press("Skip"),
  press("Previous"),
  press("Previous"),
  choose("#toolkit"),
  press("Next"),
  choose("A review on its pull request"),
  choose("A failed check"),
  press("Next"),
  press("Save"),
];

function createFixtureAgent() {
  return createAgent({
    allow: ({ component, label, action, args, confirm }) =>
      !confirm &&
      label !== undefined &&
      args.length === 0 &&
      ((component === "questionnaire-fixture-choice" &&
        action === "choose" &&
        allowedChoices.has(label)) ||
        (component === "button" &&
          action === "press" &&
          actionLabels.has(label))),
  });
}

const FixtureChoiceContext = createContext<{
  answers: Record<WalkthroughChoiceProps["group"], readonly string[]>;
  choose: Choose;
} | null>(null);

function AgentChoiceLabel({
  onChoose,
  ...props
}: FixtureChoiceOptions & ComponentPropsWithRef<"label">) {
  const handle = usePrimitive(choicePrimitive, { onChoose });
  return usePart(handle, "root", {}, props, "label");
}

function AgentChoice({
  group,
  value,
  label,
  children,
}: WalkthroughChoiceProps) {
  const state = useContext(FixtureChoiceContext);
  if (!state) {
    throw new Error("Agent choice must be inside the questionnaire fixture");
  }
  return (
    <QuestionnaireChoice
      value={value}
      checked={state.answers[group].includes(value)}
      onChange={(event) => state.choose(group, value, event.target.checked)}
      render={(props) => (
        <AgentChoiceLabel
          {...props}
          aria-label={label}
          onChoose={(_, details) => {
            if (details.source === "agent") {
              state.choose(group, value, true);
            }
          }}
        />
      )}
    >
      {label}
      {children}
    </QuestionnaireChoice>
  );
}

function EnabledFixture({ agent }: { agent: Agent }) {
  const [answers, setAnswers] = useState<
    Record<WalkthroughChoiceProps["group"], readonly string[]>
  >({ channel: [], events: [] });
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState("");

  // Both inputs control the same choice state. The Questionnaire still owns
  // step changes, validation, and form submission.
  function updateChoice(
    group: WalkthroughChoiceProps["group"],
    value: string,
    checked: boolean
  ) {
    setAnswers((previous) => {
      const selection = new Set(previous[group]);
      if (checked) {
        if (group === "channel") {
          selection.clear();
        }
        selection.add(value);
      } else {
        selection.delete(value);
      }
      return { ...previous, [group]: [...selection] };
    });
  }

  async function run(denied: boolean) {
    setPending(true);
    setResult("");
    try {
      const receipt = await agent.act({
        steps: denied ? [choose(deniedChoice)] : walkthrough,
      });
      if (receipt.ok) {
        setResult("SDK agent actions completed.");
      } else if (
        denied &&
        receipt.error?.message.startsWith("The app refused")
      ) {
        setResult("SDK agent was refused the restricted choice.");
      } else {
        setResult(
          receipt.error?.message ?? "SDK agent actions did not finish."
        );
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <FixtureChoiceContext.Provider value={{ answers, choose: updateChoice }}>
      <div className="flex flex-wrap gap-2" data-agent-hidden>
        <Button
          disabled={pending}
          onClick={() => run(true)}
          variant="secondary"
        >
          Try a restricted choice
        </Button>
        <Button disabled={pending} onClick={() => run(false)}>
          Run SDK agent walkthrough
        </Button>
        <p className="text-muted-foreground w-full text-sm">
          Start the walkthrough from a fresh fixture. Reload to start over.
        </p>
      </div>
      {result && <p role="status">{result}</p>}
      <QuestionnaireWalkthrough
        Choice={AgentChoice}
        actionPrefix={actionPrefix}
      />
    </FixtureChoiceContext.Provider>
  );
}

function QuestionnaireAgentFixture() {
  const [agent, setAgent] = useState<Agent>();
  return agent ? (
    <EnabledFixture agent={agent} />
  ) : (
    <>
      <div>
        <Button
          onClick={() => setAgent(createFixtureAgent())}
          variant="secondary"
        >
          Enable SDK agent for this fixture
        </Button>
      </div>
      <QuestionnaireWalkthrough />
    </>
  );
}

export { QuestionnaireAgentFixture };
