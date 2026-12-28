import {
  formatDay,
  formatEventTime,
  getColorStyle,
  getDayEvents,
  getToday,
  isSameMonth,
  WEEKDAYS,
  type LocalEvent,
} from "../calendar";

const MAX_CHIPS = 2;

interface CalendarMonthProps {
  // Any day of the month shown.
  month: string;
  days: string[];
  events: LocalEvent[];
  writeBlockDay: string | null;
  onAdd: (day: string) => void;
  onEdit: (item: LocalEvent) => void;
  onOpenDay: (day: string) => void;
  onWriteBlock: (day: string) => void;
}

export function CalendarMonth({
  month,
  days,
  events,
  writeBlockDay,
  onAdd,
  onEdit,
  onOpenDay,
  onWriteBlock,
}: CalendarMonthProps) {
  const today = getToday();

  function handleDay(day: string) {
    // Small screens show dots instead of events, so a tap opens the day.
    if (window.matchMedia("(max-width: 700px)").matches) onOpenDay(day);
    else onAdd(day);
  }

  return (
    <section className="calendar-card calendar-month" aria-label="Month">
      {WEEKDAYS.map((name) => (
        <span key={name} className="calendar-weekday">{name}</span>
      ))}

      {days.map((day) => {
        const items = getDayEvents(events, day);
        const hidden = items.length - MAX_CHIPS;
        const date = formatDay(day, { weekday: "long", day: "numeric", month: "long" });

        return (
          <div
            key={day}
            className={[
              "calendar-cell",
              !isSameMonth(day, month) && "outside",
              day === today && "today",
            ].filter(Boolean).join(" ")}
          >
            <button
              type="button"
              className="calendar-cell-button"
              aria-label={`${date}, ${items.length} ${items.length === 1 ? "event" : "events"}`}
              aria-current={day === today ? "date" : undefined}
              onClick={() => handleDay(day)}
            >
              {Number(day.slice(8))}
            </button>

            {items.slice(0, MAX_CHIPS).map((item) => (
              <button
                key={item.event.id}
                type="button"
                className="calendar-chip"
                style={getColorStyle(item.event.color)}
                title={`${item.event.title}, ${formatEventTime(item)}`}
                onClick={() => onEdit(item)}
              >
                {!item.event.all_day && <time>{item.startTime}</time>} {item.event.title}
              </button>
            ))}

            {hidden > 0 && (
              <button
                type="button"
                className="calendar-more"
                aria-label={`${hidden} more on ${date}`}
                onClick={() => onOpenDay(day)}
              >
                +{hidden} more
              </button>
            )}

            {day === writeBlockDay && hidden < 0 && (
              <button
                type="button"
                className="calendar-chip suggested"
                title="Suggested: plan time to write"
                onClick={() => onWriteBlock(day)}
              >
                Write block
              </button>
            )}

            <span className="calendar-dots" aria-hidden="true">
              {items.map(({ event }) => (
                <span
                  key={event.id}
                  className="calendar-dot"
                  style={getColorStyle(event.color)}
                />
              ))}
            </span>
          </div>
        );
      })}
    </section>
  );
}
