"use client";

import { Button } from "@outfitter/parks/components/button";
import { SettingsIcon } from "@solar-icons/react/linear/settings";
import { useRef, useState } from "react";

import { sequoiaNavigation } from "../../../demos/sequoia-navigation";
import { AppFrame } from "../../../registry/app-shell/app-shell";
import { QuestionnaireQueue } from "../../../registry/questionnaire-queue/questionnaire-queue";

export default function RegistryExtensionFixture() {
  const settle = useRef<{ resolve: () => void; reject: () => void } | null>(
    null
  );
  const [calls, setCalls] = useState(0);
  return (
    <div className="grid gap-4 p-4">
      <div className="flex gap-2">
        <Button onClick={() => settle.current?.resolve()}>Save answer</Button>
        <Button onClick={() => settle.current?.reject()}>Fail answer</Button>
        <span>Attempts {calls}</span>
      </div>
      <div className="h-160">
        <AppFrame
          navigation={{
            ...sequoiaNavigation,
            section: <p>Saved trails</p>,
            footerItems: [
              {
                icon: SettingsIcon,
                solid: SettingsIcon,
                id: "help",
                label: "Help",
                href: "#help",
              },
            ],
          }}
          place="needs-you"
          title="Questions"
        >
          <QuestionnaireQueue
            asks={[
              {
                id: "trail",
                title: "Which trail?",
                from: "Muir",
                age: "1m",
                options: [{ label: "River" }, { label: "Summit" }],
              },
              {
                id: "reply",
                title: "What should we bring?",
                from: "Muir",
                age: "2m",
              },
            ]}
            onAnswer={() => {
              setCalls((value) => value + 1);
              // The fixture exposes settlement controls for pending and failure checks.
              // eslint-disable-next-line promise/avoid-new
              return new Promise<void>((resolve, reject) => {
                settle.current = {
                  resolve,
                  reject: () => reject(new Error("fixture")),
                };
              });
            }}
          />
        </AppFrame>
      </div>
    </div>
  );
}
