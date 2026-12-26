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
