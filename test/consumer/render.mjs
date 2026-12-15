import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import { CodeRef } from "@outfitter/parks/components/code-ref";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@outfitter/parks/components/dialog";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@outfitter/parks/components/field";
import { Footnote } from "@outfitter/parks/components/footnote";
import { Message } from "@outfitter/parks/components/message";
import {
  RadioGroup,
  RadioGroupItem,
} from "@outfitter/parks/components/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@outfitter/parks/components/select";
import { Trace, TraceStep } from "@outfitter/parks/components/trace";
import { defaultTheme } from "@outfitter/parks/lib/theme";
import { cn } from "@outfitter/parks/lib/utils";
// Runs inside a throwaway app that installed the packed @outfitter/parks.
// It imports the published entry points the way an app would and renders
// them on the server, so a broken export map or import alias fails here.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const packageRoot = path.dirname(
  fileURLToPath(import.meta.resolve("@outfitter/parks/package.json"))
);
for (const guide of ["README.md", "docs/authoring.md", "docs/ui.md"]) {
  const guidePath = path.join(packageRoot, guide);
  const markdown = readFileSync(guidePath, "utf8");
  for (const match of markdown.matchAll(
    /\]\((?<target>[^)#]+)(?:#[^)]+)?\)/gu
  )) {
    const target = match.groups?.target ?? "";
    if (
      !target.includes("://") &&
      !existsSync(path.resolve(path.dirname(guidePath), target))
    ) {
      throw new Error(`${guide} links to missing packed path ${target}`);
    }
  }
}

const html = renderToStaticMarkup(
  h(
    Card,
    null,
    h(CardHeader, null, h(CardTitle, null, "Merge once CI is green?")),
    h(
      CardContent,
      null,
      h(Badge, null, "Recommended"),
      h(Footnote, { id: "approval-note" }, "Approval is recorded."),
      h(Button, null, "Approve"),
      h(Button, { render: h("a", { href: "/routes" }) }, "Routes"),
      h(
        Field,
        { invalid: true, name: "trail" },
        h(FieldLabel, null, "Trail name"),
        h(FieldControl, { id: "trail" }),
        h(FieldDescription, null, "Choose a trail name"),
        h(FieldError, null, "Trail name is required")
      ),
      h(Checkbox, { defaultChecked: "indeterminate", name: "map" }),
      h(
        RadioGroup,
        { defaultValue: "meadow", name: "route" },
        h(
          FieldLabel,
          { htmlFor: "meadow" },
          h(
            Field,
            null,
            h(FieldTitle, { id: "meadow-title" }, "Meadow"),
            h(FieldDescription, null, "An open trail"),
            h(RadioGroupItem, {
              "aria-labelledby": "meadow-title",
              id: "meadow",
              value: "meadow",
            })
          )
        ),
        h(RadioGroupItem, { value: "summit", disabled: true })
      ),
      h(
        Select,
        {
          name: "difficulty",
          items: [{ value: { id: "easy" }, label: "Easy" }],
          defaultValue: { id: "easy" },
          itemToValue: (value) => value.id,
        },
        h(SelectTrigger, { "aria-label": "Difficulty" }, h(SelectValue)),
        h(SelectContent, null, h(SelectItem, { value: { id: "easy" } }, "Easy"))
      ),
      h(
        Dialog,
        null,
        h(DialogTrigger, null, "Trail settings"),
        h(DialogContent, null, h(DialogTitle, null, "Edit trail settings"))
      ),
      h(Message, { from: "you" }, "Which trail changed?"),
      h(
        Message,
        { from: "agent", author: "Cairn" },
        h(
          "a",
          {
            href: "/trails/pull/47",
            "aria-label": "Trails pull request 47 (merged)",
          },
          h(CodeRef, { kind: "pr", state: "merged" }, "trails#47")
        ),
        h(
          Trace,
          null,
          h(
            TraceStep,
            {
              title: "Check route markers",
              status: "running",
              defaultOpen: true,
            },
            "The junction marker is in place."
          )
        )
      )
    )
  )
);

const expectations = [
  [
    "footnote paragraph and caller id",
    /<p[^>]*data-slot="footnote"[^>]*id="approval-note"[^>]*>Approval is recorded\.<\/p>/u.test(
      html
    ),
  ],
  ['data-slot="card"', html.includes('data-slot="card"')],
  ['data-slot="button"', html.includes('data-slot="button"')],
  ["Approve", html.includes("Approve")],
  ["button link", html.includes('href="/routes"')],
  ["field associations", html.includes("aria-describedby=")],
  ["field error", html.includes("Trail name is required")],
  ["mixed checkbox", html.includes('aria-checked="mixed"')],
  [
    "Select renders a labeled combobox and serializes the object id",
    html.includes('role="combobox"') &&
      html.includes('aria-label="Difficulty"') &&
      /<textarea [^>]*name="difficulty"[^>]*>easy<\/textarea>/u.test(html),
  ],
  [
    "Dialog renders a closed trigger without its popup",
    html.includes('aria-haspopup="dialog"') &&
      html.includes("Trail settings") &&
      !html.includes("Edit trail settings"),
  ],
  [
    "radio card label targets the visible radio and title",
    html.includes('for="meadow"') &&
      html.includes('id="meadow-title"') &&
      (html.match(/<button [^>]*role="radio"[^>]*>/g) ?? []).some(
        (radio) =>
          radio.includes('id="meadow"') &&
          radio.includes('aria-labelledby="meadow-title"') &&
          radio.includes("aria-describedby=")
      ),
  ],
  [
    "named native inputs",
    ["trail", "map", "route"].every((name) => html.includes(`name="${name}"`)),
  ],
  [
    "messages identify both speakers and give only the user's turn a bubble",
    html.includes('class="sr-only">You said:</span>') &&
      html.includes('class="sr-only">Cairn said:</span>') &&
      html.match(/data-slot="message-bubble"/gu)?.length === 1 &&
      /data-slot="message-bubble"[^>]*>Which trail changed\?<\/div>/u.test(
        html
      ),
  ],
  [
    "a caller owns link navigation and can expand the abbreviated reference",
    html.includes(
      'href="/trails/pull/47" aria-label="Trails pull request 47 (merged)"'
    ) &&
      html.includes('data-slot="code-ref" data-state="merged"') &&
      html.includes('trails#47<span class="sr-only"> (merged)</span>'),
  ],
  [
    "Trace renders its open disclosure and one explicit step announcement",
    html.includes('aria-expanded="true"') &&
      html.includes("The junction marker is in place.") &&
      html.includes(
        'role="status" aria-atomic="true" class="sr-only">Check route markers: Running'
      ) &&
      html.includes('data-slot="trace-step-icon" aria-hidden="true"'),
  ],
  ["cn merges", cn("p-2", "p-4") === "p-4"],
  ["default theme", defaultTheme.color.brand === "orange"],
];
const failed = expectations.filter(([, ok]) => !ok);
if (failed.length > 0) {
  console.error(
    "render check failed:",
    failed.map(([name]) => name).join(", ")
  );
  console.error(html);
  process.exit(1);
}
console.log("render ok");
