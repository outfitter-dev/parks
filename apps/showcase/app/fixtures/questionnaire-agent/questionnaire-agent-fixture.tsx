"use client";

import { Button } from "@outfitter/parks/components/button";
import { QuestionnaireChoice } from "@outfitter/parks/components/questionnaire";
import { definePrimitive } from "@ui-sdk/core";
import { createAgent } from "@ui-sdk/react/agent";
import type { AgentStep } from "@ui-sdk/react/agent";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { useState } from "react";
import type { ComponentPropsWithRef } from "react";

import { QuestionnaireWalkthrough } from "../../../demos/questionnaire-walkthrough";
import type { WalkthroughChoiceProps } from "../../../demos/questionnaire-walkthrough";

type Agent = ReturnType<typeof createAgent>;
const choicePrimitive = definePrimitive({
  name: "questionnaire-fixture-choice",
  state: () => ({}),
  api: (context) => ({
    choose: () => {
      const label = context.element("root");
      const input = label instanceof HTMLLabelElement ? label.control : null;
      if (input instanceof HTMLInputElement && !input.checked) {
        // Use the real input so the Questionnaire engine owns answer updates,
        // including what gets cleared when someone skips and goes back.
        input.click();
      }
    },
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

function AgentChoiceLabel(props: ComponentPropsWithRef<"label">) {
  const handle = usePrimitive(choicePrimitive, {});
  return usePart(handle, "root", {}, props, "label");
}

function AgentChoice({ value, label, children }: WalkthroughChoiceProps) {
  return (
    <QuestionnaireChoice
      value={value}
      render={(props) => <AgentChoiceLabel {...props} aria-label={label} />}
    >
      {label}
      {children}
    </QuestionnaireChoice>
  );
}

function EnabledFixture({ agent }: { agent: Agent }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState("");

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
    <>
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
    </>
  );
}

function QuestionnaireAgentFixture() {
  const [agent, setAgent] = useState<Agent>();
  return agent ? (
    <EnabledFixture agent={agent} />
  ) : (
    <div className="grid justify-items-start gap-3">
      <p className="text-muted-foreground text-sm">
        Enable the fixture to try the same questionnaire by keyboard or SDK
        agent.
      </p>
      <Button
        onClick={() => setAgent(createFixtureAgent())}
        variant="secondary"
      >
        Enable SDK agent for this fixture
      </Button>
    </div>
  );
}

export { QuestionnaireAgentFixture };
