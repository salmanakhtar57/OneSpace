import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getCalendarStats, getEvents } from "../api/client";
import {
  addDays,
  CALENDAR_VIEWS,
  formatHour,
  formatTitle,
  getToday,
  getVisibleDays,
  getWriteBlockDay,
  moveDay,
  newDraft,
  toDraft,
  toInstant,
  toLocalEvent,
  writeBlockDraft,
  type CalendarView,
  type EventDraft,
  type LocalEvent,
} from "../calendar";
import type { CalendarStats as Stats } from "../types/api";
import { BackBar } from "../components/BackBar";
import { CalendarMonth } from "../components/CalendarMonth";
import { CalendarStats, CalendarSummary } from "../components/CalendarStats";
import { CalendarTimeline } from "../components/CalendarTimeline";
import { EventForm } from "../components/EventForm";
import { RecentActivity } from "../components/RecentActivity";

// Keeps "Up next", "Free today" and today's highlight right in an open tab.
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function CalendarPage() {
  const [view, setView] = useState<CalendarView>("month");
  const [day, setDay] = useState(getToday);
  // Null until the events of the visible days have loaded.
  const [loaded, setLoaded] = useState<{ range: string; events: LocalEvent[] } | null>(null);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  // Counts saved and deleted events, to reload the recent activity.
  const [changes, setChanges] = useState(0);
  // Ignores slow responses that a newer request has replaced.
  const latestEvents = useRef(0);
  const latestStats = useRef(0);

  const days = useMemo(() => getVisibleDays(view, day), [view, day]);
  const first = days[0];
  const last = days[days.length - 1];
  const range = `${first}/${last}`;

  const loadEvents = useCallback(async () => {
    const id = ++latestEvents.current;

    try {
      const events = await getEvents(toInstant(first), toInstant(addDays(last, 1)));
      if (id !== latestEvents.current) return;
      setLoaded({ range: `${first}/${last}`, events: events.map(toLocalEvent) });
      setError("");
    } catch (err) {
      if (id === latestEvents.current) {
        setError(err instanceof Error ? err.message : "Could not load your events.");
      }
    }
  }, [first, last]);

  const loadStats = useCallback(async () => {
    const id = ++latestStats.current;

    try {
      const result = await getCalendarStats();
      if (id !== latestStats.current) return;
      setStats(result);
      setStatsFailed(false);
    } catch {
      // The calendar works without statistics.
      if (id !== latestStats.current) return;
      setStats(null);
      setStatsFailed(true);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
    const timer = window.setInterval(() => void loadEvents(), REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loadEvents]);

  useEffect(() => {
    void loadStats();
    const timer = window.setInterval(() => void loadStats(), REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loadStats]);

  function reload() {
    void loadEvents();
    void loadStats();
  }

  function openDay(next: string) {
    setDay(next);
    setView("day");
  }

  function handleNew() {
    const today = getToday();
    setDraft(newDraft(view !== "day" && days.includes(today) ? today : day));
  }

  const events = loaded?.events ?? [];
  const shared = {
    days,
    events,
    // Suggest writing time only once this range's events are known.
    writeBlockDay: loaded?.range === range ? getWriteBlockDay(events, days) : null,
    onEdit: (item: LocalEvent) => setDraft(toDraft(item)),
    onOpenDay: openDay,
    onWriteBlock: (saturday: string) => setDraft(writeBlockDraft(saturday)),
  };

  return (
    <div className="calendar-page">
      <BackBar current="Calendar" />

      <div className="calendar-toolbar">
        <div className="calendar-period">
          <button
            type="button"
            aria-label={`Previous ${view}`}
            onClick={() => setDay(moveDay(view, day, -1))}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <h1 aria-live="polite">{formatTitle(view, day)}</h1>
          <button
            type="button"
            aria-label={`Next ${view}`}
            onClick={() => setDay(moveDay(view, day, 1))}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
          </button>
        </div>

        <div className="calendar-views" role="group" aria-label="View">
          {CALENDAR_VIEWS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === view}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="calendar-actions">
          <span className="calendar-legend"><span className="calendar-dot" /> In-app</span>
          <span className="calendar-legend google">
            <span className="calendar-dot" /> Google <small>Soon</small>
          </span>
          <button type="button" className="calendar-primary" onClick={handleNew}>
            <span aria-hidden="true">+</span> New event
          </button>
        </div>
      </div>

      {error && (
        <div className="dashboard-error calendar-error" role="alert">
          {error}
          <button type="button" onClick={reload}>Reload</button>
        </div>
      )}

      <div className="calendar-main">
        {view === "month" ? (
          <CalendarMonth
            {...shared}
            month={day}
            onAdd={(date) => setDraft(newDraft(date))}
          />
        ) : (
          <CalendarTimeline
            {...shared}
            key={view}
            onAdd={(date, hour) =>
              setDraft(
                newDraft(date, formatHour(hour), hour === 23 ? "23:59" : formatHour(hour + 1)),
              )
            }
          />
        )}

        <div className="calendar-side">
          <CalendarStats stats={stats} failed={statsFailed} />
          <RecentActivity version={changes} />
        </div>
      </div>

      <CalendarSummary stats={stats} failed={statsFailed} />

      {draft && (
        <EventForm
          draft={draft}
          onClose={() => setDraft(null)}
          onChanged={() => {
            setDraft(null);
            setChanges((count) => count + 1);
            reload();
          }}
        />
      )}
    </div>
  );
}
