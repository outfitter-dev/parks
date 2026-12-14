/*
 * Fixtures and a simulated service for the Manage a collection pattern.
 * Latency and failures are deterministic so the example and its rendered
 * check see the same outcome on every run.
 */

export type PermitStatus = "Open" | "Closed";

export type Permit = {
  id: string;
  holder: string;
  trail: string;
  park: string;
  /** ISO date, used for sorting. */
  start: string;
  nights: number;
  status: PermitStatus;
  archived: boolean;
};

export const initialPermits: readonly Permit[] = [
  {
    id: "P-1041",
    holder: "Gertrude Bell",
    trail: "Half Dome cables",
    park: "Yosemite",
    start: "2026-06-04",
    nights: 2,
    status: "Open",
    archived: false,
  },
  {
    id: "P-1042",
    holder: "John Muir",
    trail: "Lyell Canyon",
    park: "Yosemite",
    start: "2026-06-11",
    nights: 3,
    status: "Open",
    archived: false,
  },
  {
    id: "P-1043",
    holder: "Isabella Bird",
    trail: "Longs Peak Keyhole",
    park: "Rocky Mountain",
    start: "2026-07-02",
    nights: 1,
    status: "Closed",
    archived: false,
  },
  {
    id: "P-1044",
    holder: "Enos Mills",
    trail: "Wild Basin",
    park: "Rocky Mountain",
    start: "2026-06-18",
    nights: 2,
    status: "Open",
    archived: false,
  },
  {
    id: "P-1045",
    holder: "Mary Kingsley",
    trail: "Bright Angel",
    park: "Grand Canyon",
    start: "2026-05-28",
    nights: 2,
    status: "Open",
    archived: false,
  },
  {
    id: "P-1046",
    holder: "Ynes Mexia",
    trail: "Hermit Trail",
    park: "Grand Canyon",
    start: "2026-06-25",
    nights: 3,
    status: "Open",
    archived: false,
  },
  {
    id: "P-1047",
    holder: "Matthew Henson",
    trail: "Harding Icefield",
    park: "Kenai Fjords",
    start: "2026-07-09",
    nights: 1,
    status: "Open",
    archived: false,
  },
  {
    id: "P-1048",
    holder: "Rachel Carson",
    trail: "Wonderland Trail",
    park: "Mount Rainier",
    start: "2026-08-01",
    nights: 4,
    status: "Closed",
    archived: false,
  },
];

const notes: Readonly<Record<string, string>> = {
  "P-1041": "Cables go up on May 22. Bring gloves for the final ascent.",
  "P-1042": "Bear canisters are required past Ireland Lake.",
  "P-1043": "Closed after the group finished a day early.",
  "P-1044": "The Ouzel Falls bridge is open again.",
  "P-1045":
    "Water at Havasupai Gardens is seasonal. Check the trailhead board.",
  "P-1046": "Hermit Creek camp holds six. This group has four.",
  "P-1047": "The Exit Glacier station radios its notes once a day.",
  "P-1048": "Closed at the holder's request.",
};

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-06-04" as "Jun 4", without depending on the reader's locale. */
export function formatStart(start: string): string {
  const [, month, day] = start.split("-").map(Number);
  return `${months[(month ?? 1) - 1] ?? ""} ${day ?? ""}`;
}

/** The park whose actions fail while the demo's failure switch is on. */
export const failingPark = "Grand Canyon";

/** The park whose notes come from a slow remote station. */
export const slowPark = "Kenai Fjords";

export const actionLatency = 700;

export function notesLatency(permit: Permit): number {
  return permit.park === slowPark ? 1800 : 400;
}

export function notesFor(id: string): string {
  return notes[id] ?? "No notes yet.";
}
