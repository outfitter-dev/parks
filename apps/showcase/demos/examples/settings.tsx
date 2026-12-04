"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@outfitter/parks/components/alert-dialog";
import { Avatar, AvatarFallback } from "@outfitter/parks/components/avatar";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@outfitter/parks/components/field";
import { Input } from "@outfitter/parks/components/input";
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
import { Switch } from "@outfitter/parks/components/switch";
import { Textarea } from "@outfitter/parks/components/textarea";
import { BellIcon as BellBold } from "@solar-icons/react/bold/bell";
import { CardIcon as CardBold } from "@solar-icons/react/bold/card";
import { LockKeyholeIcon as LockBold } from "@solar-icons/react/bold/lock-keyhole";
import { PaletteIcon as PaletteBold } from "@solar-icons/react/bold/palette";
import { UserIcon as UserBold } from "@solar-icons/react/bold/user";
import { BellIcon } from "@solar-icons/react/linear/bell";
import { CardIcon } from "@solar-icons/react/linear/card";
import { LockKeyholeIcon } from "@solar-icons/react/linear/lock-keyhole";
import { PaletteIcon } from "@solar-icons/react/linear/palette";
import { UserIcon } from "@solar-icons/react/linear/user";
import { useState } from "react";

import { AppFrame } from "../app-frame";
import type { AppNavigation } from "../app-sidebar";
import { Viewport } from "../kit";

const navigation = {
  name: "Settings",
  mark: "T",
  search: false,
  items: [
    { id: "profile", label: "Profile", icon: UserIcon, solid: UserBold },
    {
      id: "notifications",
      label: "Notifications",
      icon: BellIcon,
      solid: BellBold,
    },
    {
      id: "appearance",
      label: "Appearance",
      icon: PaletteIcon,
      solid: PaletteBold,
    },
    { id: "billing", label: "Billing", icon: CardIcon, solid: CardBold },
    {
      id: "security",
      label: "Security",
      icon: LockKeyholeIcon,
      solid: LockBold,
    },
  ],
  account: "Rachel Carson",
} satisfies AppNavigation;

const timezones = [
  { value: "america/new_york", label: "Eastern (New York)" },
  { value: "america/denver", label: "Mountain (Denver)" },
  { value: "america/los_angeles", label: "Pacific (Los Angeles)" },
  { value: "america/anchorage", label: "Alaska (Anchorage)" },
];

const notifications = [
  {
    id: "replies",
    label: "Replies and mentions",
    detail: "When someone answers your trip report or mentions you.",
    on: true,
  },
  {
    id: "permits",
    label: "Permit openings",
    detail: "When a wilderness permit you watch becomes available.",
    on: true,
  },
  {
    id: "digest",
    label: "Weekly digest",
    detail: "A Sunday summary of trail conditions in your saved parks.",
    on: false,
  },
];

const themes = [
  { value: "system", label: "System", detail: "Follow the device setting." },
  { value: "light", label: "Light", detail: "Bright surfaces, dark text." },
  { value: "dark", label: "Dark", detail: "Dim surfaces for night use." },
];

function Profile() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>How other hikers see you.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field orientation="horizontal">
            <Avatar size="lg">
              <AvatarFallback>RC</AvatarFallback>
            </Avatar>
            <Button variant="secondary" size="sm">
              Change photo
            </Button>
          </Field>
          <Field>
            <FieldLabel htmlFor="settings-name">Display name</FieldLabel>
            <Input id="settings-name" defaultValue="Rachel Carson" />
          </Field>
          <Field>
            <FieldLabel htmlFor="settings-handle">Username</FieldLabel>
            <Input id="settings-handle" defaultValue="carson" />
            <FieldDescription>
              Your profile lives at switchback.example/carson.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="settings-bio">Bio</FieldLabel>
            <Textarea
              id="settings-bio"
              defaultValue="Marine biologist. Tide pools before trailheads."
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="settings-timezone">Time zone</FieldLabel>
            <Select items={timezones} defaultValue="america/new_york">
              <SelectTrigger id="settings-timezone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {timezones.map((zone) => (
                  <SelectItem key={zone.value} value={zone.value}>
                    {zone.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter>
        <Button variant="secondary">Cancel</Button>
        <Button>Save changes</Button>
      </CardFooter>
    </Card>
  );
}

function Notifications() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>Choose what reaches your inbox.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {notifications.map((item) => (
            <Field key={item.id} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={`notify-${item.id}`}>
                  {item.label}
                </FieldLabel>
                <FieldDescription>{item.detail}</FieldDescription>
              </FieldContent>
              <Switch id={`notify-${item.id}`} defaultChecked={item.on} />
            </Field>
          ))}
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function Appearance() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Applies on this device only.</CardDescription>
      </CardHeader>
      <CardContent>
        <RadioGroup defaultValue="system">
          {themes.map((theme) => (
            <FieldLabel key={theme.value} htmlFor={`theme-${theme.value}`}>
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle id={`theme-title-${theme.value}`}>
                    {theme.label}
                  </FieldTitle>
                  <FieldDescription>{theme.detail}</FieldDescription>
                </FieldContent>
                <RadioGroupItem
                  aria-labelledby={`theme-title-${theme.value}`}
                  id={`theme-${theme.value}`}
                  value={theme.value}
                />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  return (
    <Card variant="outline">
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>
          Removes your profile, trip reports and saved parks. This cannot be
          undone.
        </CardDescription>
      </CardHeader>
      <CardFooter>
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger
            render={<Button tone="destructive" variant="tint" />}
          >
            Delete account
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Your 38 trip reports and 212 photos go with it. Anyone who saved
                them loses access.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep account</AlertDialogCancel>
              <AlertDialogAction
                tone="destructive"
                onClick={() => setOpen(false)}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  );
}

/** Account settings: a profile form, notification switches, theme choice cards and a destructive action. */
export function SettingsExample() {
  return (
    <Viewport>
      <AppFrame navigation={navigation} place="profile" title="Profile">
        <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
          <Profile />
          <Notifications />
          <Appearance />
          <DeleteAccount />
        </div>
      </AppFrame>
    </Viewport>
  );
}
