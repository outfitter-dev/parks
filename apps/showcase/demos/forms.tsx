"use client";

import { Button } from "@outfitter/parks/components/button";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@outfitter/parks/components/combobox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
  InputGroupText,
} from "@outfitter/parks/components/input-group";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@outfitter/parks/components/input-otp";
import { Kbd } from "@outfitter/parks/components/kbd";
import {
  RadioGroup,
  RadioGroupItem,
} from "@outfitter/parks/components/radio-group";
import { Switch } from "@outfitter/parks/components/switch";
import { Toggle } from "@outfitter/parks/components/toggle";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import { CopyIcon } from "@solar-icons/react/linear/copy";
import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import Link from "next/link";
import { useRef, useState } from "react";

import { agents } from "#lib/fixtures";

import { Specimen } from "./kit";
import { TextFieldExamples } from "./text-fields";

const agentNames = agents.map((agent) => agent.name);
const channels = [
  "outfitter",
  "toolkit",
  "signals",
  "zion",
  "yosemite",
  "test-routing",
];

function ParkVisitForm() {
  const [summary, setSummary] = useState("");

  return (
    <form
      aria-label="Park visit"
      className="flex max-w-md flex-col gap-4"
      onReset={() => setSummary("")}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const route = data.get("route");
        const choices = [
          route === "summit" ? "Summit" : "Meadow",
          data.has("map") ? "map included" : "no map",
          ...(data.has("permit") ? ["overnight permit"] : []),
        ];
        setSummary(choices.join(" · "));
      }}
    >
      <Field orientation="horizontal">
        <Checkbox defaultChecked="indeterminate" name="map" value="yes" />
        <FieldContent>
          <FieldLabel>Include a map</FieldLabel>
          <FieldDescription>Save a trail map with the route.</FieldDescription>
        </FieldContent>
      </Field>
      <Field disabled orientation="horizontal">
        <Checkbox defaultChecked name="permit" />
        <FieldLabel>Overnight permit</FieldLabel>
      </Field>
      <FieldSet>
        <FieldLegend variant="label">Route</FieldLegend>
        <RadioGroup aria-label="Route" defaultValue="meadow" name="route">
          <Field orientation="horizontal">
            <RadioGroupItem value="meadow" />
            <FieldLabel>Meadow</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <RadioGroupItem disabled value="ridge" />
            <FieldLabel>Ridge</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <RadioGroupItem value="summit" />
            <FieldLabel>Summit</FieldLabel>
          </Field>
        </RadioGroup>
      </FieldSet>
      <div className="flex gap-2">
        <Button type="submit">Save visit</Button>
        <Button type="reset" variant="secondary">
          Reset visit
        </Button>
      </div>
      <output aria-label="Saved visit">{summary}</output>
    </form>
  );
}

function TrailNotesForm() {
  const [summary, setSummary] = useState("");
  const [preview, setPreview] = useState(false);
  const [view, setView] = useState(["daily"]);

  return (
    <form
      aria-label="Trail notes"
      className="flex max-w-md flex-col gap-4"
      onReset={() => setSummary("")}
      onSubmit={(event) => {
        event.preventDefault();
        setSummary(
          JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))
        );
      }}
    >
      <Field name="trail">
        <FieldLabel>Trail name</FieldLabel>
        <Input id="notes-trail" defaultValue="Meadow" />
        <FieldDescription>Use the name from the map.</FieldDescription>
      </Field>
      <Field name="note">
        <FieldLabel>Trail note</FieldLabel>
        <InputGroup>
          <InputGroupTextarea defaultValue="Stay on the trail." />
          <InputGroupAddon align="block-end">
            <InputGroupText>Write a short update</InputGroupText>
            <InputGroupButton type="button" onClick={() => setPreview(true)}>
              Preview note
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>Line breaks are kept.</FieldDescription>
      </Field>
      <Field name="code" invalid>
        <FieldLabel>Guide code</FieldLabel>
        <Input defaultValue="ZION" readOnly />
        <FieldError>This code is expired.</FieldError>
      </Field>
      <Field name="archive" disabled>
        <FieldLabel>Archive tag</FieldLabel>
        <Input defaultValue="Locked" />
      </Field>
      <Field name="alerts" orientation="horizontal">
        <Switch defaultChecked value="on" />
        <FieldLabel>Trail alerts</FieldLabel>
      </Field>
      <Field name="guide-alerts" orientation="horizontal">
        <Switch checked readOnly value="on" />
        <FieldLabel>Guide alerts</FieldLabel>
      </Field>
      <Field name="archive-alerts" disabled orientation="horizontal">
        <Switch defaultChecked />
        <FieldLabel>Archive alerts</FieldLabel>
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Toggle pressed={preview} onPressedChange={setPreview}>
          Preview
        </Toggle>
        <ToggleGroup
          aria-label="Note frequency"
          deselectable={false}
          value={view}
          onValueChange={setView}
        >
          <ToggleGroupItem value="daily">Daily</ToggleGroupItem>
          <ToggleGroupItem value="weekly" disabled>
            Weekly
          </ToggleGroupItem>
          <ToggleGroupItem value="monthly">Monthly</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup aria-label="Visible details" multiple variant="outline">
          <ToggleGroupItem value="map">Map</ToggleGroupItem>
          <ToggleGroupItem value="hours">Hours</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex gap-2">
        <Button type="submit">Save notes</Button>
        <Button type="reset" variant="secondary">
          Reset notes
        </Button>
      </div>
      <output aria-label="Saved notes">{summary}</output>
    </form>
  );
}

function DeviceCodeForm() {
  const [code, setCode] = useState("");
  return (
    <form
      aria-label="Device verification"
      className="flex flex-col gap-2"
      onReset={() => setCode("")}
      onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("device-code");
        setCode(typeof value === "string" ? value : "");
      }}
    >
      <Field name="device-code">
        <FieldLabel>Device code</FieldLabel>
        <InputOTP maxLength={8} required>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
            <InputOTPSlot index={3} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
            <InputOTPSlot index={6} />
            <InputOTPSlot index={7} />
          </InputOTPGroup>
        </InputOTP>
        <FieldDescription>
          Enter the eight digits shown on the device.
        </FieldDescription>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Verify code</Button>
        <Button type="reset" variant="secondary">
          Reset code
        </Button>
      </div>
      <output aria-label="Submitted code">{code}</output>
    </form>
  );
}

export function FormsDemo() {
  return (
    <>
      <p className="mb-4">
        Try validation and recovery after a failed save in{" "}
        <Link
          className="underline underline-offset-2"
          href="/patterns/edit-settings"
        >
          Edit settings
        </Link>
        .
      </p>
      <Specimen
        title="Field"
        note="Field groups a label, control, description and error. Over a text control the label and hint start where the control's text starts."
        className="block"
      >
        <TextFieldExamples>
          <Field orientation="horizontal">
            <Checkbox id="field-digest" />
            <FieldContent>
              <FieldLabel htmlFor="field-digest">Digest instead</FieldLabel>
              <FieldDescription>
                Collect mentions and send them once an hour.
              </FieldDescription>
            </FieldContent>
          </Field>
        </TextFieldExamples>
      </Specimen>

      <Specimen
        title="Native form"
        note="The form reads named values; reset restores default choices."
        className="block"
      >
        <ParkVisitForm />
      </Specimen>

      <Specimen
        title="Trail notes"
        note="This form posts its named controls; view choices stay with the app."
        className="block"
      >
        <TrailNotesForm />
      </Specimen>

      <Specimen
        title="Radio group"
        note="A set of choices in a FieldSet. A choice with a description is a choice card. The checked card uses the primary outline."
        className="block"
      >
        <div className="grid max-w-3xl gap-8 sm:grid-cols-2">
          <FieldSet>
            <FieldLegend variant="label">Wake on</FieldLegend>
            <RadioGroup defaultValue="mentions">
              {[
                { value: "everything", label: "Every message" },
                { value: "mentions", label: "Mentions only" },
                { value: "never", label: "Never" },
              ].map((option) => (
                <Field key={option.value} orientation="horizontal">
                  <RadioGroupItem
                    id={`wake-${option.value}`}
                    value={option.value}
                  />
                  <FieldLabel
                    htmlFor={`wake-${option.value}`}
                    className="font-normal"
                  >
                    {option.label}
                  </FieldLabel>
                </Field>
              ))}
            </RadioGroup>
          </FieldSet>
          <FieldSet>
            <FieldLegend variant="label">Delivery</FieldLegend>
            <RadioGroup defaultValue="webhook">
              {[
                {
                  value: "webhook",
                  label: "Webhook",
                  detail: "POST each delivery to the agent's URL.",
                },
                {
                  value: "mcp",
                  label: "MCP inbox",
                  detail: "The agent reads its inbox when it runs.",
                },
              ].map((option) => (
                <FieldLabel
                  key={option.value}
                  htmlFor={`delivery-${option.value}`}
                >
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldTitle id={`delivery-title-${option.value}`}>
                        {option.label}
                      </FieldTitle>
                      <FieldDescription>{option.detail}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem
                      aria-labelledby={`delivery-title-${option.value}`}
                      id={`delivery-${option.value}`}
                      value={option.value}
                    />
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>
        </div>
      </Specimen>

      <Specimen
        title="Input group"
        note="An input with addons inside its edge: an icon, a unit, a shortcut or a button."
        className="grid max-w-md grid-cols-1 items-stretch"
      >
        <InputGroup>
          <InputGroupInput
            placeholder="Search agents"
            aria-label="Search agents"
          />
          <InputGroupAddon>
            <MagnifierIcon />
          </InputGroupAddon>
          <InputGroupAddon align="inline-end">
            <Kbd>/</Kbd>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupInput
            readOnly
            defaultValue="opt_live_7Hq2…f9Kc"
            className="font-mono"
            aria-label="Token"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Copy token">
              <CopyIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupInput
            type="number"
            defaultValue="15"
            aria-label="Elevation window"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>minutes</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Specimen>

      <Specimen
        title="Input OTP"
        note="Entering a device or verification code. Slots are one control high."
      >
        <DeviceCodeForm />
      </Specimen>

      <Specimen
        title="Combobox"
        note="Pick from a long list by typing. Rows share the menu row recipe, and selected chips share Badge styling."
        className="grid max-w-md grid-cols-1 items-stretch"
      >
        <Combobox>
          <ComboboxInput
            placeholder="Choose an agent"
            aria-label="Agent"
            showClear
          />
          <ComboboxContent>
            <ComboboxEmpty>No agent by that name.</ComboboxEmpty>
            <ComboboxList>
              {agentNames.map((item) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <ChannelPicker />
      </Specimen>
    </>
  );
}

function ChannelPicker() {
  const group = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<string[]>([
    "outfitter",
    "signals",
    "zion",
  ]);
  return (
    <div
      ref={group}
      data-slot="channel-picker"
      className="contents"
      onClick={() => {
        if (group.current) {
          group.current.dataset.parentClicked = "";
        }
      }}
    >
      <Combobox multiple value={value} onValueChange={setValue}>
        <ComboboxChips>
          {value.map((channel) => (
            <ComboboxChip
              key={channel}
              value={channel}
              removeLabel={
                channel === "signals"
                  ? " "
                  : channel === "zion"
                    ? "Remove Zion channel"
                    : undefined
              }
            >
              {channel === "signals" ? (
                <span className="text-trim">{channel}</span>
              ) : undefined}
            </ComboboxChip>
          ))}
          <ComboboxChipsInput
            placeholder="Add a channel"
            aria-label="Channels"
          />
        </ComboboxChips>
        <ComboboxContent>
          <ComboboxEmpty>No channel by that name.</ComboboxEmpty>
          <ComboboxList>
            {channels.map((item) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox multiple value={["yosemite"]} disabled>
        <ComboboxChips>
          <ComboboxChip value="yosemite" />
          <ComboboxChipsInput aria-label="Locked channels" />
        </ComboboxChips>
      </Combobox>
    </div>
  );
}
