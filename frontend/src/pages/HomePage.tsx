import { useCallback, useEffect, useState } from "react";

import { getStats } from "../api/client";
import type { StatsResponse } from "../types/api";
import { HomeNav } from "../components/HomeNav";
import { HomeSection } from "../components/HomeSection";
import { ProfileBanner } from "../components/ProfileBanner";
import { ReminderStrip } from "../components/ReminderStrip";

export function HomePage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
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

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  function handleRetry() {
    setError("");
    setLoadingStats(true);
    void loadStats();
  }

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
          title="Life"
          rows={[
            { label: "Yearly, monthly and weekly goals", icon: "target", value: "Soon" },
            { label: "Wheel of life", icon: "wheel", value: "Open →", active: true, href: "#/life" },
            { label: "Career", icon: "briefcase", value: "Soon" },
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
          title="Social"
          rows={[
            { label: "Substack and Medium", icon: "posts", value: "Open →", active: true, href: "#/social" },
            { label: "LinkedIn and X", icon: "share", value: "Later" },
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
