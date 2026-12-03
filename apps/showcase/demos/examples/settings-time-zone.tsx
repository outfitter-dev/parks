"use client";

import { Button } from "@outfitter/parks/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@outfitter/parks/components/dialog";
import { Field, FieldLabel } from "@outfitter/parks/components/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@outfitter/parks/components/select";
import type { SelectProps } from "@outfitter/parks/components/select";
import { lazy, Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";

const SettingsAgent = lazy(() => import("./settings-agent"));

const storageKey = "parks-showcase:time-zone";
const fieldName = "timeZone";
const fieldLabel = "Time zone";
const saveLabel = "Save time zone";

const zones = [
  ["America/New_York", "Eastern (New York)"],
  ["America/Halifax", "Atlantic (Halifax)"],
  ["America/Chicago", "Central (Chicago)"],
  ["America/Denver", "Mountain (Denver)"],
  ["America/Los_Angeles", "Pacific (Los Angeles)"],
  ["America/Anchorage", "Alaska (Anchorage)"],
  ["Pacific/Honolulu", "Hawaii (Honolulu)"],
  ["America/Mexico_City", "Mexico City"],
  ["America/Bogota", "Bogotá"],
  ["America/Lima", "Lima"],
  ["America/Santiago", "Santiago"],
  ["America/Sao_Paulo", "São Paulo"],
  ["Atlantic/Azores", "Azores"],
  ["Europe/London", "London"],
  ["Europe/Paris", "Paris"],
  ["Africa/Cairo", "Cairo"],
  ["Africa/Nairobi", "Nairobi"],
  ["Asia/Dubai", "Dubai"],
  ["Asia/Kolkata", "Kolkata"],
  ["Asia/Bangkok", "Bangkok"],
  ["Asia/Singapore", "Singapore"],
  ["Asia/Tokyo", "Tokyo"],
  ["Australia/Sydney", "Sydney"],
  ["Pacific/Auckland", "Auckland"],
].map(([id, label]) => ({
  value: { id, label },
  label,
  disabled: id === "America/Halifax",
}));

type TimeZone = (typeof zones)[number]["value"];
type Change = NonNullable<
  Extract<SelectProps<TimeZone>, { multiple?: false }>["onValueChange"]
>;
type ChangeDetails = Pick<Parameters<Change>[1], "source" | "reason">;

function findZone(id: FormDataEntryValue | null): TimeZone | undefined {
  return zones.find((zone) => !zone.disabled && zone.value.id === id)?.value;
}

const defaultZone = { id: "America/New_York", label: "Eastern (New York)" };

function TimeZoneSettings() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(defaultZone);
  const [draft, setDraft] = useState(defaultZone);
  const [change, setChange] = useState<ChangeDetails>();
  const [savedChange, setSavedChange] = useState<ChangeDetails>();
  const [helpOpen, setHelpOpen] = useState(false);
  const [agentEnabled, setAgentEnabled] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [popupContainer, setPopupContainer] = useState<HTMLElement>();

  useEffect(() => {
    setPopupContainer(document.body);
    try {
      setSaved(findZone(localStorage.getItem(storageKey)) ?? defaultZone);
    } catch {
      // The showcase still works if the browser denies storage access.
    }
  }, []);

  const updateDraft: Change = (zone, { source, reason }) => {
    if (zone) {
      setDraft(zone);
      setChange({ source, reason });
    }
  };

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const zone = findZone(new FormData(event.currentTarget).get(fieldName));
    if (!zone) {
      return;
    }
    try {
      localStorage.setItem(storageKey, zone.id);
    } catch {
      setSaveError(true);
      return;
    }
    setSaved(zone);
    setSavedChange(change);
    setOpen(false);
  }

  return (
    <Dialog
      container={popupContainer}
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setDraft({ ...saved });
          setChange(undefined);
          setSaveError(false);
        }
        setOpen(nextOpen);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="ps-field">
          <p className="text-sm font-medium">{fieldLabel}</p>
          <p className="text-muted-foreground" role="status">
            {saved.label}
            {savedChange && ` · ${savedChange.source} (${savedChange.reason})`}
          </p>
        </div>
        <DialogTrigger render={<Button size="sm" variant="secondary" />}>
          Edit time zone
        </DialogTrigger>
      </div>
      {/* The SDK isolates other layers after paint; hide the parent in the same commit that opens Help. */}
      <DialogContent
        initialFocus='[data-slot="select-trigger"]'
        inert={helpOpen}
      >
        <DialogHeader>
          <DialogTitle>Time zone settings</DialogTitle>
          <DialogDescription>
            Choose the time zone used for your trip reminders.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={save}>
          <Field>
            <FieldLabel>{fieldLabel}</FieldLabel>
            <Select
              multiple={false}
              items={zones}
              name={fieldName}
              value={draft}
              itemToValue={(zone) => zone.id}
              itemToLabel={(zone) => zone.label}
              isItemEqualToValue={(item, value) => item.id === value.id}
              onValueChange={updateDraft}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {zones.map(({ disabled, label, value }) => (
                  <SelectItem key={value.id} value={value} disabled={disabled}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
            <DialogTrigger
              render={<Button className="justify-self-start" variant="ghost" />}
            >
              Time zone help
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>About time zones</DialogTitle>
                <DialogDescription>
                  Trip reminders follow the time zone saved in this browser.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="secondary" />}>
                  Back to settings
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {agentEnabled ? (
            <Suspense fallback={<p role="status">Loading settings agent…</p>}>
              <SettingsAgent fieldLabel={fieldLabel} saveLabel={saveLabel} />
            </Suspense>
          ) : (
            <Button
              className="justify-self-start"
              variant="secondary"
              onClick={() => setAgentEnabled(true)}
            >
              Enable settings agent
            </Button>
          )}
          {saveError && <p role="alert">Could not save in this browser.</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Cancel
            </DialogClose>
            <Button type="submit">{saveLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export { TimeZoneSettings };
