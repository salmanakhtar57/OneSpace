import type {
  ActivityPage,
  CalendarEvent,
  CalendarEventInput,
  CalendarStats,
  Post,
  RemindersResponse,
  StatsResponse,
  SyncResult,
  WheelArea,
  WheelRange,
  WheelResponse,
  WritingIdeasResponse,
} from "../types/api";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {}

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  if (!API_URL) {
    throw new ApiError("VITE_API_URL is not configured.");
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new ApiError("Could not reach the server. Check your connection.");
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    const detail =
      body && typeof body.detail === "string"
        ? body.detail
        : `Request failed (${response.status}).`;

    throw new ApiError(detail);
  }

  // Deleting returns no content.
  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

export async function getStats(): Promise<StatsResponse> {
  return request<StatsResponse>("/stats");
}

// Substack writing reminders
export async function getReminders(): Promise<RemindersResponse> {
  return request<RemindersResponse>("/reminders");
}

// Substack posts
export async function getLatestPosts(): Promise<Post[]> {
  return request<Post[]>("/posts/latest");
}

export async function getAllPosts(): Promise<Post[]> {
  return request<Post[]>("/posts");
}

export async function syncPosts(): Promise<SyncResult> {
  return request<SyncResult>("/posts/sync", {
    method: "POST",
  });
}

// Medium posts
export async function getLatestMediumPosts(): Promise<Post[]> {
  return request<Post[]>("/medium/posts/latest");
}

export async function getAllMediumPosts(): Promise<Post[]> {
  return request<Post[]>("/medium/posts");
}

export async function syncMediumPosts(): Promise<SyncResult> {
  return request<SyncResult>("/medium/sync", {
    method: "POST",
  });
}

// Substack writing ideas
export async function getSubstackWritingIdeas(): Promise<WritingIdeasResponse> {
  return request<WritingIdeasResponse>("/substack/writing-ideas");
}

export async function refreshSubstackWritingIdeas(): Promise<WritingIdeasResponse> {
  return request<WritingIdeasResponse>("/substack/writing-ideas/refresh", {
    method: "POST",
  });
}

// Medium writing ideas
export async function getMediumWritingIdeas(): Promise<WritingIdeasResponse> {
  return request<WritingIdeasResponse>("/medium/writing-ideas");
}

export async function refreshMediumWritingIdeas(): Promise<WritingIdeasResponse> {
  return request<WritingIdeasResponse>("/medium/writing-ideas/refresh", {
    method: "POST",
  });
}

// Wheel of life
export async function getWheel(range: WheelRange): Promise<WheelResponse> {
  return request<WheelResponse>(`/wheel?range=${range}`);
}

// Sets today's score for an area. Null removes it.
export async function saveWheelScore(
  area: WheelArea,
  score: number | null,
  range: WheelRange,
): Promise<WheelResponse> {
  return request<WheelResponse>(`/wheel/scores/${area}?range=${range}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ score }),
  });
}

// Calendar
export async function getEvents(start: string, end: string): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({ start, end });
  return request<CalendarEvent[]>(`/calendar/events?${params}`);
}

export async function createEvent(input: CalendarEventInput): Promise<CalendarEvent> {
  return request<CalendarEvent>("/calendar/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function updateEvent(
  id: number,
  input: Partial<CalendarEventInput>,
): Promise<CalendarEvent> {
  return request<CalendarEvent>(`/calendar/events/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function deleteEvent(id: number): Promise<void> {
  return request<void>(`/calendar/events/${id}`, { method: "DELETE" });
}

// Statistics for the week of a day ("YYYY-MM-DD"), this week by default.
export async function getCalendarStats(weekOf?: string): Promise<CalendarStats> {
  return request<CalendarStats>(
    weekOf ? `/calendar/stats?week_of=${weekOf}` : "/calendar/stats",
  );
}

// Recent activity. Pages start at 1.
export async function getActivity(page: number, pageSize: number): Promise<ActivityPage> {
  return request<ActivityPage>(`/activity?page=${page}&page_size=${pageSize}`);
}
