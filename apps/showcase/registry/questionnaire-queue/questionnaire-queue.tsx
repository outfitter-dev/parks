"use client";

/*
 * QuestionnaireQueue, from the Parks registry: a queue of questions waiting on a
 * person. The list sits beside the open ask on a wide container; on a narrow
 * one the list and the ask are two screens, with a progress strip and
 * previous / next. Choice asks use QuestionnaireForm (stacked or tray, with
 * shortcuts); input asks take a written reply. Open lists every ask, marking
 * the answered ones; Answered lists only those. Answers stay in the queue and
 * are reported through `onAnswer`.
 */

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@outfitter/parks/components/empty";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
import {
  Item,
  ItemDescription,
  ItemHeader,
  ItemMeta,
  ItemTarget,
  ItemTitle,
} from "@outfitter/parks/components/item";
import {
  QuestionnaireForm,
  QuestionnaireStep,
} from "@outfitter/parks/components/questionnaire";
import type { QuestionnaireOption } from "@outfitter/parks/components/questionnaire";
import { StatusDot } from "@outfitter/parks/components/status-dot";
import { Textarea } from "@outfitter/parks/components/textarea";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import { cn } from "@outfitter/parks/lib/utils";
import { CheckCircleIcon } from "@solar-icons/react/bold/check-circle";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

function withoutKey<T>(
  record: Record<string, T>,
  key: string
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(record).filter(([name]) => name !== key)
  );
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    "then" in value &&
    typeof value.then === "function"
  );
}

type QuestionnaireQuestion = {
  id: string;
  /** The question. */
  title: string;
  /** Who or what asked, shown first in the row. */
  from: string;
  /** A second label beside `from`, such as a project. */
  source?: string;
  /** How long ago it was asked. */
  age: string;
  /** A short label for the kind of ask, shown as a badge. */
  kind?: string;
  /** Background for the person answering. */
  context?: ReactNode;
  /** Choices; an ask without options takes a written reply. */
  options?: readonly QuestionnaireOption[];
  multiple?: boolean;
};

type QuestionnaireQueueProps = {
  asks: readonly QuestionnaireQuestion[];
  title?: ReactNode;
  /** Placed before the title, such as an app shell's sidebar toggle. */
  start?: ReactNode;
  layout?: "stacked" | "tray";
  shortcuts?: "letters" | "numbers";
  /** Current committed answers, if the caller owns them. */
  answers?: Readonly<Record<string, readonly string[]>>;
  /** Resolve after saving. Rejection retains the draft and offers retry. */
  onAnswer?: (id: string, answer: string[]) => unknown;
  className?: string;
};

function QueueRow({
  ask,
  active,
  answered,
  onSelect,
}: {
  ask: QuestionnaireQuestion;
  active: boolean;
  answered: boolean;
  onSelect: () => void;
}) {
  return (
    <Item size="sm" selected={active} className="gap-y-1">
      <ItemHeader>
        <ItemTitle className="gap-2">
          <ItemTarget
            stretch
            aria-label={`${ask.from}: ${ask.title}`}
            aria-pressed={active}
            onClick={onSelect}
          >
            {ask.from}
          </ItemTarget>
          {ask.source ? (
            <span className="text-muted-foreground font-normal">
              {ask.source}
            </span>
          ) : null}
        </ItemTitle>
        <span className="ms-auto flex items-center gap-2">
          <ItemMeta>{answered ? "Answered" : ask.age}</ItemMeta>
          {answered ? (
            <CheckCircleIcon className="text-success-strong size-3.5 shrink-0" />
          ) : (
            <span className="grid size-3.5 shrink-0 place-items-center">
              <StatusDot tone="info" label="Unread" />
            </span>
          )}
        </span>
      </ItemHeader>
      <ItemDescription
        emphasis={answered ? "default" : "strong"}
        className="basis-full"
      >
        {ask.title}
      </ItemDescription>
    </Item>
  );
}

function QueueProgress({
  asks,
  current,
  answers,
  onJump,
}: {
  asks: readonly QuestionnaireQuestion[];
  current: number;
  answers: Readonly<Record<string, readonly string[]>>;
  onJump: (index: number) => void;
}) {
  const done = asks.filter(
    (item) => (answers[item.id] ?? []).length > 0
  ).length;
  return (
    <div className="grid gap-2">
      <div className="flex gap-1">
        {asks.map((item, index) => {
          const answered = (answers[item.id] ?? []).length > 0;
          return (
            <QuestionnaireStep
              key={item.id}
              aria-label={`Ask ${index + 1} of ${asks.length}${answered ? ", answered" : ""}`}
              current={index === current}
              completed={answered}
              onClick={() => onJump(index)}
            />
          );
        })}
      </div>
      <p className="text-muted-foreground flex text-xs tabular-nums">
        <span>{done} answered</span>
        <span className="ml-auto">{asks.length - done} left</span>
      </p>
    </div>
  );
}

function WrittenReply({
  answer,
  onAnswer,
  sent,
  onDraft,
}: {
  sent: boolean;
  onDraft: (answer: string[]) => void;
  answer: readonly string[];
  onAnswer: (answer: string[]) => void;
}) {
  const text = answer[0] ?? "";
  return (
    <div className="mt-5 grid gap-2">
      <Field>
        <FieldLabel>Your reply</FieldLabel>
        <Textarea value={text} onValueChange={(value) => onDraft([value])} />
      </Field>
      <div className="flex items-center justify-end gap-3">
        {sent ? <span className="text-muted-foreground">Sent</span> : null}
        <Button
          disabled={text.trim() === ""}
          onClick={() => {
            onAnswer([text.trim()]);
          }}
        >
          Send reply
        </Button>
      </div>
    </div>
  );
}

function QueueDetail({
  ask,
  answer,
  layout,
  shortcuts,
  onAnswer,
  pending,
  committed,
  error,
  onDraft,
}: {
  ask: QuestionnaireQuestion;
  answer: readonly string[];
  committed: boolean;
  pending: boolean;
  error: boolean;
  onDraft: (answer: string[]) => void;
  layout: QuestionnaireQueueProps["layout"];
  shortcuts: QuestionnaireQueueProps["shortcuts"];
  onAnswer: (answer: string[], onPending: () => void) => void;
}) {
  const detailRef = useRef<HTMLDivElement>(null);
  const submit = (next: string[]) => {
    onAnswer(next, () => {
      if (detailRef.current?.contains(document.activeElement)) {
        detailRef.current.focus();
      }
    });
  };
  return (
    <div
      ref={detailRef}
      tabIndex={-1}
      aria-label={ask.title}
      className="mx-auto w-full max-w-xl p-(--pad) @3xl:p-6"
    >
      <p className="text-muted-foreground flex items-start gap-2">
        {ask.kind ? <Badge variant="outline">{ask.kind}</Badge> : null}
        <span className="min-h-5 leading-5">
          {ask.from} asked {ask.age} ago
        </span>
      </p>
      {ask.context ? (
        <div className="text-muted-foreground mt-3 text-pretty">
          {ask.context}
        </div>
      ) : null}
      <fieldset disabled={pending} aria-busy={pending} className="min-w-0">
        {ask.options && ask.options.length > 0 ? (
          <QuestionnaireForm
            key={ask.id}
            className="mt-5"
            name={ask.id}
            question={ask.title}
            options={ask.options}
            multiple={ask.multiple}
            layout={layout}
            shortcuts={shortcuts}
            value={answer}
            onPick={submit}
          />
        ) : (
          <>
            <p className="mt-3 text-base font-medium text-pretty">
              {ask.title}
            </p>
            <WrittenReply
              key={ask.id}
              answer={answer}
              onAnswer={submit}
              onDraft={onDraft}
              sent={committed && !pending && !error}
            />
          </>
        )}
      </fieldset>
      <p role="status" className="text-muted-foreground mt-2">
        {pending ? "Saving answer…" : ""}
      </p>
      {error ? (
        <div className="mt-2 grid gap-2">
          <p role="alert">Your answer could not be saved. Try again.</p>
          <Button
            disabled={!ask.options?.length && !(answer[0] ?? "").trim()}
            onClick={() => {
              detailRef.current?.focus();
              submit(
                ask.options?.length ? [...answer] : [(answer[0] ?? "").trim()]
              );
            }}
          >
            Retry answer
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function QuestionnaireQueue({
  asks,
  title = "Asks",
  start,
  layout = "stacked",
  shortcuts,
  answers: controlledAnswers,
  onAnswer,
  className,
}: QuestionnaireQueueProps) {
  const [view, setView] = useState<"open" | "answered">("open");
  const [selected, setSelected] = useState(asks[0]?.id);
  /** Which of the two narrow screens shows. Wide containers show both. */
  const [screen, setScreen] = useState<"list" | "ask">("list");
  const [localAnswers, setAnswers] = useState<Record<string, string[]>>({});
  const answers = controlledAnswers ?? localAnswers;
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});
  const [submissions, setSubmissions] = useState<
    Record<string, "pending" | "error">
  >({});
  const saving = useRef(new Set<string>());
  const index = Math.max(
    0,
    asks.findIndex((item) => item.id === selected)
  );
  const ask = asks[index];
  const isAnswered = (id: string) => (answers[id] ?? []).length > 0;
  const done = asks.filter((item) => isAnswered(item.id)).length;
  const answered = ask ? isAnswered(ask.id) : false;
  const last = index === asks.length - 1;
  const open = (next: number) => {
    const target = asks[next];
    if (target) {
      setSelected(target.id);
      setScreen("ask");
    }
  };
  const answer = (id: string, next: string[], onPending: () => void) => {
    if (saving.current.has(id)) {
      return;
    }
    saving.current.add(id);
    setDrafts((current) => ({ ...current, [id]: next }));
    const clearStatus = () =>
      setSubmissions((current) => withoutKey(current, id));
    const succeed = () => {
      if (controlledAnswers === undefined) {
        setAnswers((current) => ({ ...current, [id]: next }));
      }
      setDrafts((current) => withoutKey(current, id));
      saving.current.delete(id);
      clearStatus();
    };
    const fail = () => {
      saving.current.delete(id);
      setSubmissions((current) => ({ ...current, [id]: "error" }));
    };
    try {
      const result = onAnswer?.(id, next);
      if (isThenable(result)) {
        onPending();
        setSubmissions((current) => ({ ...current, [id]: "pending" }));
        void Promise.resolve(result).then(succeed).catch(fail);
      } else {
        succeed();
      }
    } catch {
      fail();
    }
  };
  const shown = asks.filter(
    (item) => view !== "answered" || isAnswered(item.id)
  );

  return (
    // The query container wraps the grid: an element can't query its own width.
    <div
      data-slot="questionnaire-queue"
      className={cn("@container h-full", className)}
    >
      <div className="grid h-full @3xl:grid-cols-[minmax(--spacing(64),--spacing(88))_1fr]">
        <div
          className={cn(
            "flex flex-col @3xl:border-r",
            screen === "ask" && "@max-3xl:hidden"
          )}
        >
          <div className="flex min-h-14 items-center gap-1.5 ps-3 pe-2">
            {start}
            <h2 className="min-w-0 truncate font-semibold">{title}</h2>
            <ToggleGroup
              aria-label="Show"
              className="ms-auto"
              deselectable={false}
              value={[view]}
              onValueChange={(next) => {
                if (next[0] === "open" || next[0] === "answered") {
                  setView(next[0]);
                }
              }}
            >
              <ToggleGroupItem value="open">Open</ToggleGroupItem>
              <ToggleGroupItem value="answered">Answered</ToggleGroupItem>
            </ToggleGroup>
          </div>
          {shown.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  {view === "answered"
                    ? "Nothing answered yet"
                    : "Nothing waiting"}
                </EmptyTitle>
                <EmptyDescription>
                  {view === "answered"
                    ? "Asks you answer move here, with the answer attached."
                    : "New asks appear here."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <p className="text-muted-foreground px-4 pb-2 text-xs tabular-nums @3xl:hidden">
                {done} of {asks.length} answered
              </p>
              <div className="p-2 pt-0">
                {shown.map((item) => (
                  <QueueRow
                    key={item.id}
                    ask={item}
                    active={item.id === ask?.id}
                    answered={isAnswered(item.id)}
                    onSelect={() => open(asks.indexOf(item))}
                  />
                ))}
              </div>
            </>
          )}
        </div>
        {ask ? (
          <div
            className={cn(
              "flex min-h-160 flex-col @3xl:min-h-0",
              screen === "list" && "@max-3xl:hidden"
            )}
          >
            <div className="grid gap-3 px-2 pb-3 @3xl:hidden">
              <div className="flex h-14 items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setScreen("list")}
                >
                  <AltArrowLeftIcon data-icon="inline-start" />
                  All asks
                </Button>
                <span className="text-muted-foreground ml-auto pe-2 tabular-nums">
                  {index + 1} of {asks.length}
                </span>
              </div>
              <div className="px-2">
                <QueueProgress
                  asks={asks}
                  current={index}
                  answers={answers}
                  onJump={open}
                />
              </div>
            </div>
            <div className="flex-1">
              <QueueDetail
                key={ask.id}
                ask={ask}
                layout={layout}
                shortcuts={shortcuts}
                answer={drafts[ask.id] ?? answers[ask.id] ?? []}
                committed={drafts[ask.id] === undefined && isAnswered(ask.id)}
                pending={submissions[ask.id] === "pending"}
                error={submissions[ask.id] === "error"}
                onDraft={(next) =>
                  setDrafts((current) => ({ ...current, [ask.id]: next }))
                }
                onAnswer={(next, onPending) => answer(ask.id, next, onPending)}
              />
            </div>
            <div className="bg-background sticky bottom-0 flex items-center gap-2 border-t p-2 @3xl:hidden">
              <Button
                variant="ghost"
                disabled={index === 0}
                onClick={() => open(index - 1)}
              >
                <AltArrowLeftIcon data-icon="inline-start" />
                Previous
              </Button>
              {last ? (
                <Button
                  className="ml-auto"
                  variant={answered ? "default" : "secondary"}
                  onClick={() => setScreen("list")}
                >
                  {done === asks.length ? "Done" : "Back to list"}
                </Button>
              ) : (
                <Button
                  className="ml-auto"
                  variant={answered ? "default" : "secondary"}
                  onClick={() => open(index + 1)}
                >
                  {answered ? "Next" : "Skip"}
                  <AltArrowRightIcon data-icon="inline-end" />
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type { QuestionnaireQueueProps, QuestionnaireQuestion };
