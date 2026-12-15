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
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [synchronous, setSynchronous] = useState(false);
  const [received, setReceived] = useState("");
  return (
    <div className="grid min-w-0 gap-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => settle.current?.resolve()}>Save answer</Button>
        <Button onClick={() => settle.current?.reject()}>Fail answer</Button>
        <Button
          onClick={() =>
            setAnswers((current) => ({
              ...current,
              reply: ["External answer"],
            }))
          }
        >
          Load answer
        </Button>
        <Button onClick={() => setSynchronous(true)}>
          Use synchronous save
        </Button>
        <span>Attempts {calls}</span>
        <span className="min-w-0 break-words">Received {received}</span>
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
            answers={answers}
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
            onAnswer={(id, next) => {
              setReceived(next.join(", "));
              setCalls((value) => value + 1);
              if (synchronous) {
                return setAnswers((current) => ({ ...current, [id]: next }));
              }
              // The fixture exposes settlement controls for pending and failure checks.
              // eslint-disable-next-line promise/avoid-new
              return new Promise<void>((resolve, reject) => {
                settle.current = {
                  resolve: () => {
                    setAnswers((current) => ({ ...current, [id]: next }));
                    resolve();
                  },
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
