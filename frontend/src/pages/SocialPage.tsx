import { useCallback, useEffect, useState } from "react";

import {
  getLatestPosts,
  getLatestMediumPosts,
  getStats,
} from "../api/client";
import type { Post, StatsResponse } from "../types/api";
import { BackBar } from "../components/BackBar";
import { ProfileBanner } from "../components/ProfileBanner";
import { PublicationPanel } from "../components/PublicationPanel";
import { ReminderStrip } from "../components/ReminderStrip";

export function SocialPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [mediumPosts, setMediumPosts] = useState<Post[]>([]);

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingMediumPosts, setLoadingMediumPosts] = useState(true);

  const [dashboardError, setDashboardError] = useState("");

  const refreshStats = useCallback(async () => {
    try {
      const result = await getStats();
      setStats(result);
    } catch (error) {
      setDashboardError(
        error instanceof Error ? error.message : "Could not load statistics.",
      );
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const refreshPosts = useCallback(async () => {
    try {
      const result = await getLatestPosts();
      setPosts(result);
    } catch (error) {
      setDashboardError(
        error instanceof Error ? error.message : "Could not load Substack posts.",
      );
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  const refreshMediumPosts = useCallback(async () => {
    try {
      const result = await getLatestMediumPosts();
      setMediumPosts(result);
    } catch (error) {
      setDashboardError(
        error instanceof Error ? error.message : "Could not load Medium posts.",
      );
    } finally {
      setLoadingMediumPosts(false);
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    await Promise.all([
      refreshStats(),
      refreshPosts(),
      refreshMediumPosts(),
    ]);
  }, [refreshStats, refreshPosts, refreshMediumPosts]);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

  function handleRetry() {
    setDashboardError("");
    setLoadingStats(true);
    setLoadingPosts(true);
    setLoadingMediumPosts(true);
    void refreshDashboard();
  }

  return (
    <>
      <BackBar current="Social" />

      <ReminderStrip lastSyncedAt={stats?.last_synced_at ?? null} />

      <ProfileBanner stats={stats} loading={loadingStats} />

      {dashboardError && (
        <div className="dashboard-error" role="alert">
          {dashboardError}
          <button type="button" onClick={handleRetry}>
            Retry
          </button>
        </div>
      )}

      <section className="publication-grid">
        <PublicationPanel
          platform="substack"
          posts={posts}
          onPostsUpdated={setPosts}
          onSynced={refreshStats}
        />

        <PublicationPanel
          platform="medium"
          posts={mediumPosts}
          onPostsUpdated={setMediumPosts}
          onSynced={refreshStats}
        />
      </section>

      {loadingPosts && (
        <p className="loading-note">Loading your latest Substack posts...</p>
      )}

      {loadingMediumPosts && (
        <p className="loading-note">Loading your latest Medium posts...</p>
      )}
    </>
  );
}
