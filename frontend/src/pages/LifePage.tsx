import { useCallback, useEffect, useRef, useState } from "react";

import { getWheel, saveWheelScore } from "../api/client";
import type { WheelArea, WheelRange, WheelResponse } from "../types/api";
import { BackBar } from "../components/BackBar";
import { WheelChart } from "../components/WheelChart";
import { WheelHistory } from "../components/WheelHistory";
import {
  formatPeriod,
  getAverage,
  LOW_SCORE,
  MAX_SCORE,
  WHEEL_AREAS,
  WHEEL_RANGES,
} from "../wheel";

const RANGE_KEY = "wheel-range";
const SCORES = Array.from({ length: MAX_SCORE }, (_, index) => index + 1);

function getSavedRange(): WheelRange {
  const saved = localStorage.getItem(RANGE_KEY);
  return WHEEL_RANGES.find(({ key }) => key === saved)?.key ?? "weekly";
}

export function LifePage() {
  const [range, setRange] = useState<WheelRange>(getSavedRange);
  const [wheel, setWheel] = useState<WheelResponse | null>(null);
  // Null means the current period.
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  // What today's score was before the last change, so it can be undone.
  const [undo, setUndo] = useState<{ area: WheelArea; score: number | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Ignores a slow response for a range that is no longer selected.
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const id = ++latestLoad.current;
    setError("");

    try {
      const result = await getWheel(range);
      if (id === latestLoad.current) setWheel(result);
    } catch (err) {
      if (id === latestLoad.current) {
        setError(err instanceof Error ? err.message : "Could not load your wheel.");
      }
    }
  }, [range]);

  useEffect(() => {
    localStorage.setItem(RANGE_KEY, range);
    void load();
  }, [range, load]);

  function handleRange(next: WheelRange) {
    setSelectedStart(null);
    setRange(next);
  }

  async function save(area: WheelArea, score: number | null, isUndo = false) {
    if (saving || !wheel) return;

    const previous = wheel.today_scores[area] ?? null;
    setSaving(true);
    setError("");

    try {
      setWheel(await saveWheelScore(area, score, range));
      setUndo(isUndo ? null : { area, score: previous });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the score.");
    } finally {
      setSaving(false);
    }
  }

  const loading = wheel?.range !== range;
  const periods = wheel?.periods ?? [];
  const shown =
    periods.find((period) => period.start === selectedStart) ?? periods[0];
  const isCurrent = shown === periods[0];
  const previous = periods[periods.indexOf(shown) + 1];
  const average = shown ? getAverage(shown.scores) : null;
  const scored = shown ? Object.keys(shown.scores).length : 0;
  const currentLabel = WHEEL_RANGES.find(({ key }) => key === range)!.current;
  const undoLabel = WHEEL_AREAS.find(({ key }) => key === undo?.area)?.label;

  return (
    <>
      <BackBar current="Life" />

      <div className="wheel-toolbar">
        <h1>Wheel of life</h1>

        <div className="wheel-ranges" role="group" aria-label="Time range">
          {WHEEL_RANGES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === range}
              disabled={saving}
              onClick={() => handleRange(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="dashboard-error wheel-error" role="alert">
          {error}
          <button type="button" onClick={() => void load()}>
            Reload
          </button>
        </div>
      )}

      {!wheel && !error && <p className="wheel-note">Loading your wheel...</p>}

      {wheel && shown && (
        <div className={loading ? "wheel-content loading" : "wheel-content"}>
          <section className="wheel-card wheel-main" aria-labelledby="wheel-period">
            <div>
              <WheelChart
                scores={shown.scores}
                onScore={
                  isCurrent && !loading
                    ? (area, score) => void save(area, score)
                    : undefined
                }
              />
              <p className="wheel-note">
                {isCurrent
                  ? "Click a slice to score it from 1 (centre) to 10 (edge)."
                  : "Past periods are read-only."}{" "}
                When all areas are scored, those at {LOW_SCORE} or below stay in colour.
              </p>
            </div>

            <div>
              <div className="wheel-card-header">
                <div>
                  <h2 id="wheel-period">
                    {isCurrent ? currentLabel : formatPeriod(shown, wheel.range)}
                  </h2>
                  <p className="wheel-note">
                    {isCurrent && `${formatPeriod(shown, wheel.range)} · `}
                    {scored} of {WHEEL_AREAS.length} scored
                    {average !== null && ` · average ${average.toFixed(1)}`}
                  </p>
                </div>

                {!isCurrent && (
                  <button
                    type="button"
                    className="wheel-link"
                    onClick={() => setSelectedStart(null)}
                  >
                    Back to current
                  </button>
                )}

                {isCurrent && undo && (
                  <button
                    type="button"
                    className="wheel-link"
                    disabled={saving || loading}
                    onClick={() => void save(undo.area, undo.score, true)}
                  >
                    Undo {undoLabel}
                  </button>
                )}
              </div>

              <ul className="wheel-areas">
                {WHEEL_AREAS.map(({ key, label, color }) => {
                  const score = shown.scores[key];
                  const before = previous?.scores[key];
                  const change =
                    score !== undefined && before !== undefined ? score - before : null;

                  return (
                    <li key={key}>
                      <span className="wheel-swatch" style={{ background: color }} />
                      <span>{label}</span>
                      <span className="wheel-change">
                        {change !== null &&
                          (change === 0
                            ? "No change"
                            : `${change > 0 ? "▲" : "▼"} ${Math.abs(change)}`)}
                      </span>
                      {isCurrent ? (
                        <select
                          aria-label={`${label} score`}
                          value={score ?? ""}
                          disabled={loading}
                          onChange={(event) => void save(key, Number(event.target.value))}
                        >
                          <option value="" disabled>–</option>
                          {SCORES.map((value) => (
                            <option key={value} value={value}>{value}</option>
                          ))}
                        </select>
                      ) : (
                        <strong>{score ?? "–"}</strong>
                      )}
                    </li>
                  );
                })}
              </ul>
              {previous && (
                <p className="wheel-note">
                  Changes are compared with {formatPeriod(previous, wheel.range)}.
                </p>
              )}
            </div>
          </section>

          <WheelHistory
            periods={periods}
            range={wheel.range}
            selectedStart={shown.start}
            onSelect={setSelectedStart}
          />
        </div>
      )}
    </>
  );
}
