import { useEffect, useState } from "react";

import { getActivity } from "../api/client";
import { formatExactTime, formatTimeAgo } from "../calendar";
import type { ActivityKind, ActivityPage } from "../types/api";

const PAGE_SIZE = 10;

const ICONS: Record<ActivityKind, string> = {
  event_created: "M12 5v14M5 12h14",
  event_updated: "M14 5l5 5M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z",
  event_deleted: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
};

interface RecentActivityProps {
  // Goes up after every change, which reloads the list from page 1.
  version: number;
}

export function RecentActivity({ version }: RecentActivityProps) {
  const [selected, setSelected] = useState({ version, page: 1 });
  const [activity, setActivity] = useState<ActivityPage | null>(null);
  const [failed, setFailed] = useState(false);

  // A page chosen before the last change no longer counts.
  const page = selected.version === version ? selected.page : 1;

  useEffect(() => {
    let cancelled = false;

    getActivity(page, PAGE_SIZE)
      .then((result) => {
        if (cancelled) return;
        setActivity(result);
        setFailed(false);
      })
      .catch(() => {
        // The rest of the page works without the activity list.
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [page, version]);

  function renderContent() {
    if (failed) return <p className="calendar-muted">Activity unavailable</p>;
    if (!activity) return <p className="calendar-muted">Loading activity...</p>;
    if (activity.total === 0) return <p className="calendar-muted">No activity yet</p>;

    return (
      <>
        {/* The key makes a new page start scrolled to the top. */}
        <ul key={`${version}-${page}`}>
          {activity.items.map((item) => (
            <li key={item.id}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[item.kind]} />
              </svg>
              <span title={item.summary}>{item.summary}</span>
              <time dateTime={item.created_at} title={formatExactTime(item.created_at)}>
                {formatTimeAgo(item.created_at)}
              </time>
            </li>
          ))}
        </ul>

        <div className="activity-pages">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setSelected({ version, page: page - 1 })}
          >
            Previous
          </button>
          <span aria-live="polite">Page {page} of {activity.total_pages}</span>
          <button
            type="button"
            disabled={page >= activity.total_pages}
            onClick={() => setSelected({ version, page: page + 1 })}
          >
            Next
          </button>
        </div>
      </>
    );
  }

  return (
    <section className="calendar-card activity-card" aria-labelledby="activity-heading">
      <h2 id="activity-heading">Recent activity</h2>
      {renderContent()}
    </section>
  );
}
