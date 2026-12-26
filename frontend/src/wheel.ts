import type { WheelArea, WheelPeriod, WheelRange, WheelScores } from "./types/api";

export const MAX_SCORE = 10;
// Areas at or below this score are highlighted as needing attention.
export const LOW_SCORE = 5;

// Clockwise from the top. `ink` is the text colour used on top of `color`.
export const WHEEL_AREAS: {
  key: WheelArea;
  label: string;
  color: string;
  ink: string;
}[] = [
  { key: "friends", label: "Friends", color: "#f0b51f", ink: "#101936" },
  { key: "family", label: "Family", color: "#dd9a22", ink: "#101936" },
  { key: "romantic", label: "Romantic", color: "#ffcb47", ink: "#101936" },
  { key: "heart", label: "Heart", color: "#f8727b", ink: "#101936" },
  { key: "mind", label: "Mind", color: "#d14a56", ink: "#ffffff" },
  { key: "body", label: "Body", color: "#f79ba2", ink: "#101936" },
  { key: "growth", label: "Growth", color: "#1599b5", ink: "#101936" },
  { key: "money", label: "Money", color: "#1b7288", ink: "#ffffff" },
  { key: "mission", label: "Mission", color: "#1fc0f2", ink: "#101936" },
];

export const WHEEL_RANGES: { key: WheelRange; label: string; current: string }[] = [
  { key: "weekly", label: "Weekly", current: "This week" },
  { key: "monthly", label: "Monthly", current: "This month" },
  { key: "quarterly", label: "Quarterly", current: "This quarter" },
  { key: "five_months", label: "5 months", current: "These 5 months" },
];

export function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00`);
}

export function formatPeriod(period: WheelPeriod, range: WheelRange): string {
  const start = parseDay(period.start);
  const end = parseDay(period.end);

  if (range === "quarterly") {
    return `Q${start.getMonth() / 3 + 1} ${start.getFullYear()}`;
  }

  const format = new Intl.DateTimeFormat("en-US", {
    day: range === "weekly" ? "numeric" : undefined,
    month: "short",
    year: "numeric",
  });

  return format.formatRange(start, end);
}

export function getAverage(scores: WheelScores): number | null {
  const values = Object.values(scores);
  if (values.length === 0) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}
