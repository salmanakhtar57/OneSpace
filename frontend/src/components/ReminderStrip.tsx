import { useEffect, useState } from "react";

import { getReminders } from "../api/client";
import type { Reminder } from "../types/api";

const STORAGE_KEY = "onespace.dismissed_reminders";
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

interface ReminderStripProps {
  // Reminders reload when this changes, so a synced article clears them.
  lastSyncedAt: string | null;
  // Show only this kind. Shows every reminder when omitted.
  kind?: Reminder["kind"];
}

function readDismissed(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function writeDismissed(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage is unavailable: the dismissal lasts until the next load.
  }
}

export function ReminderStrip({ lastSyncedAt, kind }: ReminderStripProps) {
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { reminders: current } = await getReminders();
        if (cancelled) return;

        // Keep only ids that are still active so the list cannot grow forever.
        const dismissed = readDismissed().filter((id) =>
          current.some((reminder) => reminder.id === id),
        );
        writeDismissed(dismissed);
        setReminders(current.filter(({ id }) => !dismissed.includes(id)));
      } catch {
        // A reminder problem must never affect the dashboard.
        if (!cancelled) setReminders([]);
      }
    }

    void load();
    // An open tab still shows and clears reminders on time.
    const timer = window.setInterval(() => void load(), REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [lastSyncedAt]);

  function handleDismiss(id: string) {
    writeDismissed([...readDismissed(), id]);
    setReminders((current) => current.filter((reminder) => reminder.id !== id));
  }

  const visible = kind
    ? reminders.filter((reminder) => reminder.kind === kind)
    : reminders;

  if (visible.length === 0) return null;

  return (
    <div className="reminder-strip" role="status">
      {visible.map((reminder) => (
        <div className="reminder-row" key={reminder.id}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9Z" />
            <path d="M10 20a2.2 2.2 0 0 0 4 0" />
          </svg>

          <span>{reminder.message}</span>

          <button
            type="button"
            className="icon-action"
            onClick={() => handleDismiss(reminder.id)}
            aria-label="Dismiss reminder"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m7 7 10 10M17 7 7 17" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
