"use client";

import { Button } from "@outfitter/parks/components/button";
import { createAgent } from "@ui-sdk/react/agent";
import { useState } from "react";

const allowedZone = "Mountain (Denver)";
const restrictedZone = "Hawaii (Honolulu)";
let agent: ReturnType<typeof createAgent> | undefined;

function settingsAgent(fieldLabel: string, saveLabel: string) {
  agent ??= createAgent({
    allow: ({ component, label, action, args }) =>
      (component === "select" &&
        label === fieldLabel &&
        action === "setValue" &&
        (args[0] === allowedZone ||
          (typeof args[0] === "object" &&
            args[0] !== null &&
            "id" in args[0] &&
            args[0].id === "America/Denver"))) ||
      (component === "button" && label === saveLabel && action === "press"),
  });
  return agent;
}

function SettingsAgent({
  fieldLabel,
  saveLabel,
}: {
  fieldLabel: string;
  saveLabel: string;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function choose(zone: string) {
    setPending(true);
    setError("");
    try {
      const result = await settingsAgent(fieldLabel, saveLabel).act({
        steps: [
          { ref: fieldLabel, action: "setValue", args: [zone] },
          { ref: saveLabel, action: "press" },
        ],
      });
      if (!result.ok) {
        setError(
          zone === restrictedZone
            ? "The settings agent is not allowed to save Hawaii time."
            : "The settings agent could not save."
        );
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground text-sm">
        This fixture lets the agent save Mountain time only.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={pending}
          size="sm"
          variant="secondary"
          onClick={() => choose(allowedZone)}
        >
          Ask agent to save Mountain
        </Button>
        <Button
          disabled={pending}
          size="sm"
          variant="secondary"
          onClick={() => choose(restrictedZone)}
        >
          Ask agent to save Hawaii
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default SettingsAgent;
