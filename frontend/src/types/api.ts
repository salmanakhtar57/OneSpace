export interface SyncResult {
  fetched: number;
  new: number;
  skipped_duplicates: number;
  skipped_empty: number;
  message?: string;
  already_running?: boolean;
}

export interface Post {
  id: number;
  title: string;
  url: string;
  published_at: string | null;
  created_at: string;
}

export interface StatsResponse {
  substack_posts: number;
  medium_posts: number;
  last_published_at: string | null;
  days_since_last_post: number | null;
  last_synced_at: string | null;
}

export interface Reminder {
  id: string;
  kind: "saturday" | "gap";
  message: string;
  days_since_last_post: number;
}

export interface RemindersResponse {
  reminders: Reminder[];
}

export interface WritingIdeasResponse {
  summary: string;
  ideas: string[];
}

export type WheelRange = "weekly" | "monthly" | "quarterly" | "five_months";

export type WheelArea =
  | "friends"
  | "family"
  | "romantic"
  | "heart"
  | "mind"
  | "body"
  | "growth"
  | "money"
  | "mission";

export type WheelScores = Partial<Record<WheelArea, number>>;

export interface WheelPeriod {
  start: string;
  end: string;
  scores: WheelScores;
}

export interface WheelResponse {
  range: WheelRange;
  today_scores: WheelScores;
  // Newest first. The first one is the current period.
  periods: WheelPeriod[];
}

export interface CalendarEventInput {
  title: string;
  notes: string | null;
  start_at: string;
  // Exclusive. An all-day event ends at midnight after its last day.
  end_at: string;
  all_day: boolean;
  is_writing: boolean;
  // "#rrggbb", or null for the app's own event colour.
  color: string | null;
}

export interface CalendarEvent extends CalendarEventInput {
  id: number;
}

export interface CalendarStats {
  week: {
    start: string;
    events: number;
    booked_hours: number;
    // Monday first.
    hours_per_day: number[];
  };
  up_next: Pick<CalendarEvent, "id" | "title" | "start_at" | "all_day" | "color">[];
  writing_month: { hours: number; blocks: number };
  free_today: { free_minutes: number; longest_gap_minutes: number };
}

export type ActivityKind = "event_created" | "event_updated" | "event_deleted";

export interface Activity {
  id: number;
  kind: ActivityKind;
  entity_type: string;
  entity_id: number | null;
  title: string;
  summary: string;
  created_at: string;
}

export interface ActivityPage {
  // Newest first.
  items: Activity[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}
