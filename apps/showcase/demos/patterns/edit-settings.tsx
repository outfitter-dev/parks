"use client";

import { Button } from "@outfitter/parks/components/button";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
import { Prose } from "@outfitter/parks/components/prose";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Specimen } from "../kit";

const initialName = "Rachel Carson";

const messages = {
  idle: "",
  pending: "Saving…",
  failed: "Save failed. Your draft is still here.",
  saved: "Name saved.",
  reset: "Example reset.",
  discarded: "Draft discarded.",
};

function NameEditor() {
  const [saved, setSaved] = useState(initialName);
  const [draft, setDraft] = useState(initialName);
  const [failNext, setFailNext] = useState(false);
  const [status, setStatus] = useState<keyof typeof messages>("idle");
  const input = useRef<HTMLInputElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const discard = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const name = draft.trim();
  const pending = status === "pending";
  const failed = status === "failed";
  const canSave = name !== "" && name !== saved && !pending;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function save() {
    if (!canSave || timer.current !== undefined) {
      return;
    }
    // Move keyboard focus before the submit control disables. Enter already
    // leaves focus in the draft, and async completion never moves it.
    if (document.activeElement === submit.current) {
      input.current?.focus();
    }
    setStatus("pending");
    setFailNext(false);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      if (failNext) {
        setStatus("failed");
        return;
      }
      setSaved(name);
      setDraft(name);
      setStatus("saved");
    }, 1000);
  }

  function reset() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setSaved(initialName);
    setDraft(initialName);
    setFailNext(false);
    setStatus("reset");
    input.current?.focus();
  }

  return (
    <form
      className="flex w-full min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <p className="wrap-anywhere">
        Saved name: <strong>{saved}</strong>
      </p>
      <Field invalid={!name}>
        <FieldLabel>Draft name</FieldLabel>
        <Input
          ref={input}
          value={draft}
          readOnly={pending}
          onValueChange={(value) => {
            setDraft(value);
            setStatus("idle");
          }}
        />
        {!name && <FieldError>Enter a name to save.</FieldError>}
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button ref={submit} type="submit" disabled={!canSave}>
          {failed ? "Retry" : "Save"}
        </Button>
        <Button
          ref={discard}
          type="button"
          variant="outline"
          disabled={pending || draft === saved}
          onClick={() => {
            if (document.activeElement === discard.current) {
              input.current?.focus();
            }
            setDraft(saved);
            setStatus("discarded");
          }}
        >
          Discard
        </Button>
        <p role="status">{messages[status]}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <Field orientation="horizontal" className="w-auto" disabled={pending}>
          <Checkbox
            checked={failNext}
            onCheckedChange={(checked) => setFailNext(checked === true)}
          />
          <FieldLabel>Fail next save (demo only)</FieldLabel>
        </Field>
        <Button type="button" variant="secondary" size="sm" onClick={reset}>
          Reset
        </Button>
      </div>
    </form>
  );
}

export function EditSettingsPattern() {
  return (
    <div className="max-w-2xl">
      <Specimen
        title="Profile name"
        note="Changes stay on this page. Reset starts the example over."
      >
        <NameEditor />
      </Specimen>
      <Prose>
        <h2>When to use Save</h2>
        <p>
          Use Save when someone needs to review a change or discard it before
          others see it. For a reversible preference like showing a map layer, a
          switch can apply the change immediately.
        </p>
        <h2>What changes</h2>
        <p>
          Typing changes only the draft. Save or Enter submits the trimmed name
          once and locks the field until the request finishes. Only a successful
          save replaces the saved name. Discard restores the latest confirmed
          name.
        </p>
        <h2>Who owns the change</h2>
        <p>
          Parks connects the field label and error to the input. The app keeps
          both names, checks for a blank or unchanged draft and handles retries.
          In a real app, the server validates and stores the name, then returns
          the confirmed value.
        </p>
        <h2>Check the result</h2>
        <ol>
          <li>
            Enter a different name, select Fail next save and press Enter in the
            field. Check that the draft survives and the saved name stays put.
          </li>
          <li>
            Choose Retry. Once the saved name updates, edit it again and choose
            Discard. The name you just saved should return.
          </li>
          <li>
            Start another save and choose Reset before it finishes. The original
            name should stay in both places.
          </li>
        </ol>
        <h2>Related examples</h2>
        <p>
          See the full profile in{" "}
          <Link href="/examples/settings">Settings</Link>, field validation in{" "}
          <Link href="/components/forms">Forms</Link> and controls in{" "}
          <Link href="/components/inputs">Inputs</Link>.
        </p>
      </Prose>
    </div>
  );
}
