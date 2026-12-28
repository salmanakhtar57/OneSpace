import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";

import {
  DAY_MINUTES,
  formatDay,
  formatEventTime,
  formatHour,
  getColorStyle,
  getDayEvents,
  getToday,
  placeEvents,
  toMinutes,
  WRITE_BLOCK,
  type LocalEvent,
} from "../calendar";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const FIRST_VISIBLE_HOUR = 6;

interface CalendarTimelineProps {
  // One day, or the seven days of a week.
  days: string[];
  events: LocalEvent[];
  writeBlockDay: string | null;
  onAdd: (day: string, hour: number) => void;
  onEdit: (item: LocalEvent) => void;
  onOpenDay: (day: string) => void;
  onWriteBlock: (day: string) => void;
}

function getPosition(start: number, end: number, lane = 0, lanes = 1): CSSProperties {
  return {
    top: `${(start / DAY_MINUTES) * 100}%`,
    height: `${((end - start) / DAY_MINUTES) * 100}%`,
    left: `${(lane / lanes) * 100}%`,
    width: `${100 / lanes}%`,
  };
}

export function CalendarTimeline({
  days,
  events,
  writeBlockDay,
  onAdd,
  onEdit,
  onOpenDay,
  onWriteBlock,
}: CalendarTimelineProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const today = getToday();
  const isWeek = days.length > 1;

  // Start at the first visible hour. Earlier hours are above it.
  useEffect(() => {
    if (!scroller.current || !body.current) return;
    scroller.current.scrollTop =
      (body.current.offsetHeight / HOURS.length) * FIRST_VISIBLE_HOUR;
  }, []);

  function handleColumn(event: MouseEvent<HTMLDivElement>, day: string) {
    // Ignore clicks on the events inside the column.
    if (event.target !== event.currentTarget) return;

    const { top, height } = event.currentTarget.getBoundingClientRect();
    const hour = Math.floor(((event.clientY - top) / height) * HOURS.length);
    onAdd(day, Math.min(Math.max(hour, 0), HOURS.length - 1));
  }

  return (
    <section className="calendar-card" aria-label={isWeek ? "Week" : "Day"}>
      <div className="timeline" ref={scroller}>
        <div
          className={isWeek ? "timeline-grid week" : "timeline-grid"}
          style={{ "--days": days.length } as CSSProperties}
        >
          <div className="timeline-corner" />
          {days.map((day) => (
            <div key={day} className={day === today ? "timeline-head today" : "timeline-head"}>
              {isWeek && (
                <button
                  type="button"
                  aria-label={`Open ${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}`}
                  onClick={() => onOpenDay(day)}
                >
                  {formatDay(day, { weekday: "short" })} <strong>{Number(day.slice(8))}</strong>
                </button>
              )}

              {getDayEvents(events, day)
                .filter(({ event }) => event.all_day)
                .map((item) => (
                  <button
                    key={item.event.id}
                    type="button"
                    className="calendar-chip"
                    style={getColorStyle(item.event.color)}
                    title={`${item.event.title}, all day`}
                    onClick={() => onEdit(item)}
                  >
                    {item.event.title}
                  </button>
                ))}
            </div>
          ))}

          <div className="timeline-hours" ref={body} aria-hidden="true">
            {HOURS.map((hour) => (
              <span key={hour}>{formatHour(hour)}</span>
            ))}
          </div>
          {days.map((day) => (
            <div
              key={day}
              className={day === today ? "timeline-day today" : "timeline-day"}
              onClick={(event) => handleColumn(event, day)}
            >
              {day === writeBlockDay && (
                <button
                  type="button"
                  className="calendar-chip suggested"
                  style={getPosition(
                    toMinutes(WRITE_BLOCK.startTime),
                    toMinutes(WRITE_BLOCK.endTime),
                  )}
                  title="Suggested: plan time to write"
                  onClick={() => onWriteBlock(day)}
                >
                  Write block
                </button>
              )}

              {placeEvents(
                getDayEvents(events, day).filter(({ event }) => !event.all_day),
              ).map(({ item, start, end, lane, lanes }) => (
                <button
                  key={item.event.id}
                  type="button"
                  className="calendar-chip"
                  style={{
                    ...getPosition(start, end, lane, lanes),
                    ...getColorStyle(item.event.color),
                  }}
                  title={`${item.event.title}, ${formatEventTime(item)}`}
                  onClick={() => onEdit(item)}
                >
                  {item.event.title} <time>{formatEventTime(item)}</time>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
