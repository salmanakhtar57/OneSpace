import { formatUpNext, getColorStyle, WEEKDAYS } from "../calendar";
import type { CalendarStats as Stats } from "../types/api";

interface CalendarStatsProps {
  stats: Stats | null;
  failed: boolean;
}

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

// The column beside the calendar.
export function CalendarStats({ stats, failed }: CalendarStatsProps) {
  if (!stats) {
    return (
      <aside className="calendar-stats" aria-label="Statistics">
        <p className="calendar-card calendar-muted">
          {failed ? "Stats unavailable" : "Loading stats..."}
        </p>
      </aside>
    );
  }

  const { week, up_next: upNext } = stats;
  const longest = Math.max(...week.hours_per_day);

  return (
    <aside className="calendar-stats" aria-label="Statistics">
      <section className="calendar-card">
        <h2>This week</h2>
        <div className="calendar-numbers">
          <p><strong>{week.events}</strong> {week.events === 1 ? "event" : "events"}</p>
          <p><strong>{week.booked_hours}h</strong> booked</p>
        </div>
      </section>

      <section className="calendar-card">
        <h2>Hours per day</h2>
        <ul className="calendar-bars">
          {week.hours_per_day.map((hours, index) => (
            <li
              key={WEEKDAYS[index]}
              // Focusable, so a click or tap also shows the hours.
              tabIndex={0}
              aria-label={`${WEEKDAYS[index]}: ${hours} hours`}
            >
              <span
                className="calendar-bar"
                style={{ height: longest ? `${(hours / longest) * 100}%` : 0 }}
              >
                <span className="calendar-bar-hours" aria-hidden="true">
                  {WEEKDAYS[index]}: {hours}h
                </span>
              </span>
              <span aria-hidden="true">{WEEKDAYS[index][0]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="calendar-card">
        <h2>Up next</h2>
        {upNext.length === 0 && <p className="calendar-muted">Nothing planned</p>}
        <ul className="calendar-up-next">
          {upNext.map((event) => (
            <li key={event.id}>
              <span className="calendar-dot" style={getColorStyle(event.color)} />
              <span>{event.title}</span>
              <time dateTime={event.start_at}>
                {formatUpNext(event.start_at, event.all_day)}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}

// The row of cards under the calendar.
export function CalendarSummary({ stats, failed }: CalendarStatsProps) {
  const missing = failed ? "Stats unavailable" : "Loading...";

  return (
    <div className="calendar-summary">
      <section className="calendar-card google">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.4 5.6A9 9 0 1 0 21 12h-8M16.2 8.4A5 5 0 1 0 17 12" />
        </svg>
        <div>
          <h2>Google Calendar</h2>
          <p>Coming soon</p>
        </div>
      </section>

      <section className="calendar-card">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 5l5 5M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z" />
        </svg>
        <div>
          <h2>Writing time this month</h2>
          <p>
            {stats
              ? `${stats.writing_month.hours}h in ${plural(stats.writing_month.blocks, "block")}`
              : missing}
          </p>
        </div>
      </section>

      <section className="calendar-card">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2" />
        </svg>
        <div>
          <h2>Free today</h2>
          <p>
            {stats
              ? `${formatMinutes(stats.free_today.free_minutes)}, longest ${formatMinutes(stats.free_today.longest_gap_minutes)}`
              : missing}
          </p>
        </div>
      </section>
    </div>
  );
}
