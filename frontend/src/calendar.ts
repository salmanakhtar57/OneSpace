import type { CSSProperties } from "react";

import type { CalendarEvent } from "./types/api";

// Days are "YYYY-MM-DD" and times "HH:MM", both in the app timezone. Keep the
// timezone the same as REMINDER_TIMEZONE in the backend.
const TIMEZONE = import.meta.env.VITE_APP_TIMEZONE || "Asia/Karachi";

export type CalendarView = "month" | "week" | "day";

export const CALENDAR_VIEWS: { key: CalendarView; label: string }[] = [
  { key: "month", label: "Month" },
  { key: "week", label: "Week" },
  { key: "day", label: "Day" },
];

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Google Calendar's event colours. Null is the app's own event colour.
export const EVENT_COLORS: { name: string; value: string | null }[] = [
  { name: "Default", value: null },
  { name: "Tomato", value: "#d50000" },
  { name: "Flamingo", value: "#e67c73" },
  { name: "Tangerine", value: "#f4511e" },
  { name: "Banana", value: "#f6bf26" },
  { name: "Sage", value: "#33b679" },
  { name: "Basil", value: "#0b8043" },
  { name: "Peacock", value: "#039be5" },
  { name: "Blueberry", value: "#3f51b5" },
  { name: "Lavender", value: "#7986cb" },
  { name: "Grape", value: "#8e24aa" },
  { name: "Graphite", value: "#616161" },
];

// Gives an event's chip or dot its colour.
export function getColorStyle(color: string | null): CSSProperties {
  return color ? ({ "--event-color": color } as CSSProperties) : {};
}

const DAY_MS = 24 * 60 * 60 * 1000;
export const DAY_MINUTES = 24 * 60;

// An event with its times converted to the app timezone.
export interface LocalEvent {
  event: CalendarEvent;
  firstDay: string;
  lastDay: string;
  startTime: string;
  endTime: string;
}

// What the event form edits.
export interface EventDraft {
  // The event being edited. Missing for a new event.
  id?: number;
  title: string;
  day: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  isWriting: boolean;
  color: string | null;
  notes: string;
  // Days after the first one, for all-day events that cover several days.
  extraDays: number;
}

// Swedish formatting gives "2026-12-29 10:00".
const localFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function toLocal(moment: number | string): { day: string; time: string } {
  const [day, time] = localFormat.format(new Date(moment)).split(" ");
  return { day, time };
}

export function toInstant(day: string, time = "00:00"): string {
  const wanted = Date.parse(`${day}T${time}:00Z`);
  let instant = wanted;

  // The second pass corrects days when the clocks change.
  for (let pass = 0; pass < 2; pass += 1) {
    const local = toLocal(instant);
    instant += wanted - Date.parse(`${local.day}T${local.time}:00Z`);
  }

  return new Date(instant).toISOString();
}

export function getToday(): string {
  return toLocal(Date.now()).day;
}

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/* Days */

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

export function addDays(day: string, count: number): string {
  return new Date(parseDay(day).getTime() + count * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function getMonday(day: string): string {
  return addDays(day, -((parseDay(day).getUTCDay() + 6) % 7));
}

function daysBetween(first: string, last: string): number {
  return (parseDay(last).getTime() - parseDay(first).getTime()) / DAY_MS;
}

// First day of the month `count` months away.
function addMonths(day: string, count: number): string {
  const date = parseDay(day);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1))
    .toISOString()
    .slice(0, 10);
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

// The days a view shows. A month is filled up to whole weeks.
export function getVisibleDays(view: CalendarView, day: string): string[] {
  if (view === "day") return [day];

  let first = getMonday(day);
  let count = 7;

  if (view === "month") {
    first = getMonday(addMonths(day, 0));
    const lastOfMonth = addDays(addMonths(day, 1), -1);
    count = daysBetween(first, getMonday(lastOfMonth)) + 7;
  }

  return Array.from({ length: count }, (_, index) => addDays(first, index));
}

// The day to show after pressing the previous (-1) or next (1) arrow.
export function moveDay(view: CalendarView, day: string, step: 1 | -1): string {
  if (view === "day") return addDays(day, step);
  if (view === "week") return addDays(day, step * 7);

  const month = addMonths(day, step);
  const today = getToday();
  return isSameMonth(month, today) ? today : month;
}

export function formatDay(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(
    parseDay(day),
  );
}

export function formatTitle(view: CalendarView, day: string): string {
  if (view === "month") return formatDay(day, { month: "long", year: "numeric" });
  if (view === "day") {
    return formatDay(day, {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  const monday = getMonday(day);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatRange(parseDay(monday), parseDay(addDays(monday, 6)));
}

/* Events */

export function toLocalEvent(event: CalendarEvent): LocalEvent {
  const start = toLocal(event.start_at);
  const end = toLocal(event.end_at);

  return {
    event,
    firstDay: start.day,
    // An all-day event ends at midnight after its last day.
    lastDay: event.all_day ? addDays(end.day, -1) : end.day,
    startTime: start.time,
    endTime: end.time,
  };
}

// All-day events come first, then the others by start time.
export function getDayEvents(events: LocalEvent[], day: string): LocalEvent[] {
  return events
    .filter(({ firstDay, lastDay }) => firstDay <= day && day <= lastDay)
    .sort((a, b) => Number(b.event.all_day) - Number(a.event.all_day));
}

export function formatEventTime({ event, startTime, endTime }: LocalEvent): string {
  return event.all_day ? "All day" : `${startTime}–${endTime}`;
}

// "10:00" for today, otherwise the weekday, or the date from a week ahead.
export function formatUpNext(startAt: string, allDay: boolean): string {
  const { day, time } = toLocal(startAt);
  const today = getToday();

  if (day <= today) return allDay ? "Today" : time;
  if (day < addDays(today, 7)) return formatDay(day, { weekday: "short" });
  return formatDay(day, { day: "numeric", month: "short" });
}

/* Recent activity */

// "2 min ago" or "3 h ago" for today, then "Yesterday", then the date.
export function formatTimeAgo(moment: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(moment)) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const { day } = toLocal(moment);
  const today = getToday();
  if (day === today) return `${Math.floor(minutes / 60)} h ago`;
  if (day === addDays(today, -1)) return "Yesterday";

  return formatDay(day, {
    day: "numeric",
    month: "short",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}

export function formatExactTime(moment: string): string {
  const { day, time } = toLocal(moment);
  return `${formatDay(day, { day: "numeric", month: "long", year: "numeric" })}, ${time}`;
}

/* Event form */

export function newDraft(day: string, startTime = "09:00", endTime = "10:00"): EventDraft {
  return {
    title: "",
    day,
    startTime,
    endTime,
    allDay: false,
    isWriting: false,
    color: null,
    notes: "",
    extraDays: 0,
  };
}

export function toDraft({ event, firstDay, lastDay, startTime, endTime }: LocalEvent): EventDraft {
  return {
    ...newDraft(firstDay),
    // An all-day event has no times, so it keeps the defaults.
    ...(event.all_day ? {} : { startTime, endTime }),
    id: event.id,
    title: event.title,
    allDay: event.all_day,
    isWriting: event.is_writing,
    color: event.color,
    notes: event.notes ?? "",
    extraDays: daysBetween(firstDay, lastDay),
  };
}

// Saturday of this week, when no writing is planned this week. It needs the
// events of the whole week, so it returns null when they are not all visible.
export function getWriteBlockDay(events: LocalEvent[], days: string[]): string | null {
  const today = getToday();
  const monday = getMonday(today);
  const saturday = addDays(monday, 5);
  const sunday = addDays(monday, 6);

  if (today > saturday || !days.includes(monday) || !days.includes(sunday)) {
    return null;
  }

  const hasWriting = events.some(
    ({ event, firstDay, lastDay }) =>
      event.is_writing && firstDay <= sunday && lastDay >= monday,
  );

  return hasWriting ? null : saturday;
}

export const WRITE_BLOCK = { startTime: "10:00", endTime: "12:00" };

export function writeBlockDraft(day: string): EventDraft {
  return {
    ...newDraft(day, WRITE_BLOCK.startTime, WRITE_BLOCK.endTime),
    isWriting: true,
  };
}

export interface PlacedEvent {
  item: LocalEvent;
  start: number;
  end: number;
  lane: number;
  lanes: number;
}

// Puts overlapping timed events of one day side by side.
export function placeEvents(items: LocalEvent[]): PlacedEvent[] {
  const placed: PlacedEvent[] = [];
  let group: PlacedEvent[] = [];
  let groupEnd = 0;

  for (const item of items) {
    const start = toMinutes(item.startTime);
    const end = toMinutes(item.endTime);

    if (start >= groupEnd) group = [];

    const taken = group.filter((other) => other.end > start).map(({ lane }) => lane);
    let lane = 0;
    while (taken.includes(lane)) lane += 1;

    const lanes = Math.max(lane + 1, group[0]?.lanes ?? 1);
    const current = { item, start, end, lane, lanes };

    group.push(current);
    group.forEach((other) => { other.lanes = lanes; });
    groupEnd = Math.max(end, group.length === 1 ? 0 : groupEnd);
    placed.push(current);
  }

  return placed;
}
