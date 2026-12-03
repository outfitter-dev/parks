import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import { Checkbox } from "@outfitter/parks/components/checkbox";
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
import { defaultTheme } from "@outfitter/parks/lib/theme";
import { cn } from "@outfitter/parks/lib/utils";
// Runs inside a throwaway app that installed the packed @outfitter/parks.
// It imports the published entry points the way an app would and renders
// them on the server, so a broken export map or import alias fails here.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const html = renderToStaticMarkup(
  h(
    Card,
    null,
    h(CardHeader, null, h(CardTitle, null, "Merge once CI is green?")),
    h(
      CardContent,
      null,
      h(Badge, null, "Recommended"),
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
      )
    )
  )
);

const expectations = [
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
