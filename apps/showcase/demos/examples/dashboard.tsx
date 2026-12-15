"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import { Chart } from "@outfitter/parks/components/chart";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@outfitter/parks/components/progress";
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from "@outfitter/parks/components/section-header";
import { Stat } from "@outfitter/parks/components/stat";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@outfitter/parks/components/table";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import type { Tone } from "@outfitter/parks/lib/tone";
import { CalendarIcon as CalendarBold } from "@solar-icons/react/bold/calendar";
import { ChartSquareIcon as ChartBold } from "@solar-icons/react/bold/chart-square";
import { MapPointIcon as MapPointBold } from "@solar-icons/react/bold/map-point";
import { UsersGroupRoundedIcon as UsersBold } from "@solar-icons/react/bold/users-group-rounded";
import { CalendarIcon } from "@solar-icons/react/linear/calendar";
import { ChartSquareIcon } from "@solar-icons/react/linear/chart-square";
import { DownloadMinimalisticIcon } from "@solar-icons/react/linear/download-minimalistic";
import { MapPointIcon } from "@solar-icons/react/linear/map-point";
import { UsersGroupRoundedIcon } from "@solar-icons/react/linear/users-group-rounded";
import { useState } from "react";

import { AppFrame } from "../app-frame";
import type { AppNavigation } from "../app-sidebar";
import { Viewport } from "../kit";

const navigation = {
  name: "Basecamp",
  mark: "B",
  items: [
    {
      id: "overview",
      label: "Overview",
      icon: ChartSquareIcon,
      solid: ChartBold,
    },
    {
      id: "bookings",
      label: "Bookings",
      icon: CalendarIcon,
      solid: CalendarBold,
      count: 12,
    },
    { id: "sites", label: "Sites", icon: MapPointIcon, solid: MapPointBold },
    {
      id: "guests",
      label: "Guests",
      icon: UsersGroupRoundedIcon,
      solid: UsersBold,
    },
  ],
  account: "Enos Mills",
} satisfies AppNavigation;

const ranges = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
};
type Range = keyof typeof ranges;

function isRange(value: unknown): value is Range {
  return typeof value === "string" && value in ranges;
}

const stats: Record<Range, { label: string; value: string; note: string }[]> = {
  "7d": [
    { label: "Bookings", value: "312", note: "+4.6% on the last period" },
    { label: "Revenue", value: "$11,840", note: "+1.9% on the last period" },
    { label: "Occupancy", value: "81%", note: "Peak on Saturday" },
    { label: "Cancellations", value: "9", note: "2.9% of bookings" },
  ],
  "30d": [
    { label: "Bookings", value: "1,284", note: "+8.2% on the last period" },
    { label: "Revenue", value: "$48,920", note: "+3.1% on the last period" },
    { label: "Occupancy", value: "76%", note: "Peak on Saturdays" },
    { label: "Cancellations", value: "41", note: "3.2% of bookings" },
  ],
  "90d": [
    { label: "Bookings", value: "3,706", note: "+12.4% on the last period" },
    { label: "Revenue", value: "$139,410", note: "+6.8% on the last period" },
    { label: "Occupancy", value: "69%", note: "Peak in July" },
    { label: "Cancellations", value: "133", note: "3.6% of bookings" },
  ],
};

const trend = {
  "7d": { unit: "Day", values: [32, 41, 38, 45, 54, 57, 45] },
  "30d": { unit: "Week", values: [270, 308, 335, 371] },
  "90d": { unit: "Month", values: [1102, 1284, 1320] },
};

const occupancy: Record<Range, number[]> = {
  "7d": [98, 93, 77, 70, 58],
  "30d": [94, 88, 71, 63, 52],
  "90d": [89, 84, 66, 61, 47],
};

const campgrounds = [
  { name: "Watchman", park: "Zion" },
  { name: "Upper Pines", park: "Yosemite" },
  { name: "Moraine Park", park: "Rocky Mountain" },
  { name: "Blackwoods", park: "Acadia" },
  { name: "Mather", park: "Grand Canyon" },
];

type Status = "Confirmed" | "Pending" | "Cancelled";

const statusTones: Record<Status, Tone> = {
  Confirmed: "success",
  Pending: "warning",
  Cancelled: "destructive",
};

const bookings: {
  guest: string;
  site: string;
  nights: number;
  total: string;
  status: Status;
}[] = [
  {
    guest: "Isabella Bird",
    site: "Upper Pines · 42",
    nights: 3,
    total: "$108",
    status: "Confirmed",
  },
  {
    guest: "Matthew Henson",
    site: "Watchman · B17",
    nights: 2,
    total: "$80",
    status: "Pending",
  },
  {
    guest: "Rachel Carson",
    site: "Blackwoods · A9",
    nights: 4,
    total: "$120",
    status: "Confirmed",
  },
  {
    guest: "Gertrude Bell",
    site: "Mather · 301",
    nights: 1,
    total: "$30",
    status: "Cancelled",
  },
  {
    guest: "John Wesley Powell",
    site: "Moraine Park · C4",
    nights: 5,
    total: "$175",
    status: "Confirmed",
  },
];

/** An analytics dashboard: stat tiles, a ranked breakdown and recent activity. */
export function DashboardExample() {
  const [range, setRange] = useState<Range>("30d");
  return (
    <Viewport>
      <AppFrame
        navigation={navigation}
        place="overview"
        title="Overview"
        actions={
          <Button variant="secondary" size="sm">
            <DownloadMinimalisticIcon data-icon="inline-start" />
            Export
          </Button>
        }
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
          <SectionHeader size="lg">
            <SectionHeaderTitle>Summer season</SectionHeaderTitle>
            <SectionHeaderDescription>{ranges[range]}</SectionHeaderDescription>
            <SectionHeaderAction>
              <ToggleGroup
                size="sm"
                aria-label="Range"
                value={[range]}
                onValueChange={(value) => {
                  const next = value[0];
                  if (isRange(next)) {
                    setRange(next);
                  }
                }}
              >
                {Object.keys(ranges).map((key) => (
                  <ToggleGroupItem key={key} value={key}>
                    {key}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </SectionHeaderAction>
          </SectionHeader>

          <dl className="grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-4">
            {stats[range].map((stat) => (
              <Stat key={stat.label} {...stat} />
            ))}
          </dl>

          <Card>
            <CardHeader>
              <CardTitle>Booking trend</CardTitle>
              <CardDescription>{ranges[range]}</CardDescription>
            </CardHeader>
            <CardContent>
              <Chart
                label="Bookings over time"
                valueLabel="Bookings"
                data={trend[range].values.map((value, index) => ({
                  label: `${trend[range].unit} ${index + 1}`,
                  value,
                }))}
              />
            </CardContent>
          </Card>

          <div className="grid gap-6 @4xl:grid-cols-[1fr_2fr]">
            <Card>
              <CardHeader>
                <CardTitle>Occupancy by campground</CardTitle>
                <CardDescription>Share of nights booked</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  {campgrounds.map((campground, index) => {
                    const value = occupancy[range][index] ?? 0;
                    return (
                      <Progress
                        key={campground.name}
                        value={value}
                        tone={value > 90 ? "warning" : "brand"}
                      >
                        <ProgressLabel>
                          {campground.name} · {campground.park}
                        </ProgressLabel>
                        <ProgressValue />
                      </Progress>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent bookings</CardTitle>
                <CardAction>
                  <Button variant="ghost" size="sm">
                    View all
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                <Table aria-label="Recent bookings">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Guest</TableHead>
                      <TableHead>Site</TableHead>
                      <TableHead>Nights</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((booking) => (
                      <TableRow key={booking.guest}>
                        <TableCell>{booking.guest}</TableCell>
                        <TableCell>{booking.site}</TableCell>
                        <TableCell>{booking.nights}</TableCell>
                        <TableCell>{booking.total}</TableCell>
                        <TableCell>
                          <Badge tone={statusTones[booking.status]} dot>
                            {booking.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </div>
      </AppFrame>
    </Viewport>
  );
}
