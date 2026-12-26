import { useCallback, useEffect, useState } from "react";

import {
  getMediumWritingIdeas,
  getStats,
  getSubstackWritingIdeas,
} from "../api/client";
import type { StatsResponse } from "../types/api";
import { HomeNav } from "../components/HomeNav";
import { HomeSection } from "../components/HomeSection";
import { ProfileBanner } from "../components/ProfileBanner";
import { ReminderStrip } from "../components/ReminderStrip";

export function HomePage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [ideaCount, setIdeaCount] = useState<number | null>(null);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    try {
      setStats(await getStats());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load statistics.",
      );
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadIdeaCount = useCallback(async () => {
    try {
      const [substack, medium] = await Promise.all([
        getSubstackWritingIdeas(),
        getMediumWritingIdeas(),
      ]);
      setIdeaCount(substack.ideas.length + medium.ideas.length);
    } catch {
      // The row shows a dash instead of a partial count.
      setIdeaCount(null);
    }
  }, []);

  useEffect(() => {
    void loadStats();
    void loadIdeaCount();
  }, [loadStats, loadIdeaCount]);

  function handleRetry() {
    setError("");
    setLoadingStats(true);
    void loadStats();
    void loadIdeaCount();
  }

  const postCount = stats ? stats.substack_posts + stats.medium_posts : null;

  const ideasValue =
    ideaCount === null
      ? "—"
      : `${ideaCount} ${ideaCount === 1 ? "idea" : "ideas"}`;

  const postsValue =
    postCount === null
      ? "—"
      : `${postCount} ${postCount === 1 ? "post" : "posts"} total`;

  return (
    <>
      <ProfileBanner stats={stats} loading={loadingStats} />

      <HomeNav />

      {error && (
        <div className="dashboard-error" role="alert">
          {error}
          <button type="button" onClick={handleRetry}>
            Retry
          </button>
        </div>
      )}

      <ReminderStrip
        lastSyncedAt={stats?.last_synced_at ?? null}
        kind="saturday"
      />

      <div className="home-grid">
        <HomeSection
          title="Social"
          rows={[
            { label: "Substack and Medium", icon: "posts", value: "Open →", active: true, href: "#/social" },
            { label: "Writing ideas", icon: "idea", value: ideasValue, active: true, href: "#/social" },
            { label: "LinkedIn and X", icon: "share", value: "Later" },
          ]}
        />

        <HomeSection
          title="Calendar"
          rows={[
            { label: "This week", icon: "calendar", value: "Soon" },
            { label: "Publishing schedule", icon: "pencil", value: "Soon" },
            { label: "Tasks and habits", icon: "tasks", value: "Soon" },
          ]}
        />

        <HomeSection
          title="Stats"
          rows={[
            { label: "Writing overview", icon: "bars", value: postsValue, active: true },
            { label: "Everything over time", icon: "trend", value: "Later" },
          ]}
        />

        <HomeSection
          title="Finance and Health"
          rows={[
            { label: "Budget and expenses", icon: "wallet", value: "Later" },
            { label: "Walk, run and gym", icon: "activity", value: "Later" },
          ]}
        />
      </div>
    </>
  );
}
