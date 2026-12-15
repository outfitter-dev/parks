"use client";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@outfitter/parks/components/alert";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
import { Prose } from "@outfitter/parks/components/prose";
import { useEffect, useRef, useState } from "react";

import { Specimen } from "../kit";

type Decision = "allowed" | "denied";
type State = "ready" | "pending" | "failed" | Decision;

export function ApproveRequestPattern() {
  const [state, setState] = useState<State>("ready");
  const [failNext, setFailNext] = useState(false);
  const [decision, setDecision] = useState<Decision>("allowed");
  const timer = useRef<number | undefined>(undefined);
  const allow = useRef<HTMLButtonElement>(null);
  const deny = useRef<HTMLButtonElement>(null);
  const pending = state === "pending";
  const complete = state === "allowed" || state === "denied";
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function decide(next: Decision) {
    if (timer.current !== undefined || complete) return;
    setDecision(next);
    setState("pending");
    setFailNext(false);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setState(failNext ? "failed" : next);
    }, 1000);
  }

  function reset() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setState("ready");
    setFailNext(false);
    allow.current?.focus();
  }

  return (
    <div className="max-w-2xl">
      <Specimen
        title="Device access"
        note="An example request. Decisions stay on this page."
      >
        <div className="flex w-full min-w-0 flex-col gap-4">
          <Card variant="outline">
            <CardHeader>
              <CardTitle>Allow John Muir to read your trail plans?</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="grid grid-cols-1 gap-1 sm:grid-cols-[auto_1fr] sm:gap-x-6 sm:gap-y-3">
                <dt className="text-muted-foreground">Requested by</dt>
                <dd className="wrap-anywhere">
                  John Muir · Yosemite field station
                </dd>
                <dt className="text-muted-foreground">Access</dt>
                <dd>
                  Read trail names, dates and notes. Cannot edit or delete
                  plans.
                </dd>
                <dt className="text-muted-foreground">Device</dt>
                <dd>Yosemite laptop</dd>
                <dt className="text-muted-foreground">Match this code</dt>
                <dd>
                  <code>HALF-DOME</code>
                </dd>
              </dl>
              <p>
                Only allow this request if you started it and the code matches
                the one on your device. Otherwise, choose Deny.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  ref={allow}
                  aria-disabled={pending || complete}
                  onClick={() => decide("allowed")}
                >
                  Allow
                </Button>
                <Button
                  variant="secondary"
                  ref={deny}
                  aria-disabled={pending || complete}
                  onClick={() => decide("denied")}
                >
                  Deny
                </Button>
              </div>
              <p role="status">
                {pending
                  ? decision === "allowed"
                    ? "Allowing access…"
                    : "Denying access…"
                  : null}
                {state === "allowed"
                  ? "Access allowed. John Muir can read your trail plans."
                  : null}
                {state === "denied"
                  ? "Request denied. No access was granted."
                  : null}
              </p>
              {state === "failed" ? (
                <Alert tone="destructive" role="alert">
                  <AlertTitle>Decision could not be saved</AlertTitle>
                  <AlertDescription>
                    No decision is confirmed. Your request is still here. Try
                    again.
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        (decision === "allowed"
                          ? allow
                          : deny
                        ).current?.focus();
                        decide(decision);
                      }}
                    >
                      Retry {decision === "allowed" ? "Allow" : "Deny"}
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Field
              orientation="horizontal"
              className="w-auto"
              disabled={pending || complete}
            >
              <Checkbox
                checked={failNext}
                onCheckedChange={(checked) => setFailNext(checked === true)}
              />
              <FieldLabel>Fail next decision (demo only)</FieldLabel>
            </Field>
            <Button variant="secondary" size="sm" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </Specimen>
      <Prose>
        <h2>Review before deciding</h2>
        <p>
          Show who is asking, which device started the request and exactly what
          the access permits. A matching code connects this screen to the
          original request. Let someone deny an unfamiliar request without
          granting anything first.
        </p>
        <h2>Confirm once</h2>
        <p>
          Allow and Deny submit one decision. Both stay in the keyboard order
          while the request is pending and after it finishes, so focus stays
          where the person left it. The status announces progress and the
          confirmed result. A failed submission keeps the request available and
          lets Retry repeat the same decision. Reset cancels the example
          operation.
        </p>
        <h2>Who owns the decision</h2>
        <p>
          Parks supplies the controls and feedback. The description list
          composes native term and value semantics without another component.
          The app and server own requester identity, requested permissions, code
          matching, expiration, authorization, deduplication and persistence. A
          real service must return a confirmed decision before the screen says
          access was granted.
        </p>
        <h2>Check the result</h2>
        <ol>
          <li>
            Select Fail next decision, choose Allow and verify the error. Retry
            Allow should confirm access once.
          </li>
          <li>
            Reset, choose Deny and check that the result confirms no access was
            granted.
          </li>
          <li>
            Start a decision, then Reset before it finishes. The previous
            response must not change the reset request.
          </li>
          <li>
            Use the keyboard and a narrow screen. Check that the code,
            permissions and both decision buttons remain readable.
          </li>
        </ol>
      </Prose>
    </div>
  );
}
