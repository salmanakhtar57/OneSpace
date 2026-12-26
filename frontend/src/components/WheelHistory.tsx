import { useState } from "react";

import type { WheelArea, WheelPeriod, WheelRange } from "../types/api";
import {
  formatPeriod,
  getAverage,
  MAX_SCORE,
  parseDay,
  WHEEL_AREAS,
} from "../wheel";

const WIDTH = 720;
const HEIGHT = 220;
const LEFT = 32;
const RIGHT = 56;
const TOP = 14;
const BOTTOM = 30;

const y = (value: number) =>
  TOP + (1 - value / MAX_SCORE) * (HEIGHT - TOP - BOTTOM);

interface WheelHistoryProps {
  // Newest first.
  periods: WheelPeriod[];
  range: WheelRange;
  selectedStart: string;
  onSelect: (start: string) => void;
}

export function WheelHistory({
  periods,
  range,
  selectedStart,
  onSelect,
}: WheelHistoryProps) {
  const [measure, setMeasure] = useState<WheelArea | "average">("average");
  const [hovered, setHovered] = useState<number | null>(null);

  const values = periods
    .map((period) => ({
      period,
      time: parseDay(period.start).getTime(),
      value:
        measure === "average"
          ? getAverage(period.scores)
          : (period.scores[measure] ?? null),
    }))
    .filter((item): item is typeof item & { value: number } => item.value !== null)
    .reverse();

  const first = values[0]?.time ?? 0;
  const span = (values[values.length - 1]?.time ?? 0) - first;
  const points = values.map((item) => ({
    ...item,
    x: LEFT + (span ? (item.time - first) / span : 0) * (WIDTH - LEFT - RIGHT),
  }));

  const last = points[points.length - 1];
  const active = hovered === null ? undefined : points[hovered];

  function handleMove(clientX: number, box: DOMRect) {
    const x = ((clientX - box.left) / box.width) * WIDTH;
    let nearest = 0;
    points.forEach((item, index) => {
      if (Math.abs(item.x - x) < Math.abs(points[nearest].x - x)) nearest = index;
    });
    setHovered(nearest);
  }

  return (
    <section className="wheel-card wheel-history" aria-labelledby="wheel-history">
      <div className="wheel-card-header">
        <h2 id="wheel-history">Progress over time</h2>

        <select
          aria-label="Area shown in the chart"
          value={measure}
          onChange={(event) => {
            setHovered(null);
            setMeasure(event.target.value as WheelArea | "average");
          }}
        >
          <option value="average">Average of all areas</option>
          {WHEEL_AREAS.map(({ key, label }) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {points.length < 2 ? (
        <p className="wheel-note">
          The chart appears once you have scores in two or more periods.
        </p>
      ) : (
        <div className="wheel-trend">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label="Line chart of scores over time. The same values are in the table below."
            onPointerMove={(event) =>
              handleMove(event.clientX, event.currentTarget.getBoundingClientRect())
            }
            onPointerLeave={() => setHovered(null)}
          >
            {[0, 5, 10].map((tick) => (
              <g key={tick}>
                <line
                  className="wheel-grid-line"
                  x1={LEFT}
                  x2={WIDTH - RIGHT}
                  y1={y(tick)}
                  y2={y(tick)}
                />
                <text x={LEFT - 10} y={y(tick)} textAnchor="end" dominantBaseline="central">
                  {tick}
                </text>
              </g>
            ))}

            <text x={LEFT} y={HEIGHT - 6}>{formatPeriod(points[0].period, range)}</text>
            <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end">
              {formatPeriod(last.period, range)}
            </text>

            {active && (
              <line
                className="wheel-crosshair"
                x1={active.x}
                x2={active.x}
                y1={TOP}
                y2={y(0)}
              />
            )}

            <polyline
              className="wheel-line"
              points={points.map((item) => `${item.x},${y(item.value)}`).join(" ")}
            />

            {points.map((item, index) =>
              // With many periods, dots would run into each other.
              points.length <= 30 || item === last || index === hovered ? (
                <circle
                  key={item.period.start}
                  className="wheel-dot"
                  cx={item.x}
                  cy={y(item.value)}
                  r={index === hovered ? 6 : 4.5}
                />
              ) : null,
            )}

            <text
              className="wheel-end-label"
              x={last.x + 11}
              y={y(last.value)}
              dominantBaseline="central"
            >
              {Number(last.value.toFixed(1))}
            </text>
          </svg>

          {active && (
            <div
              className="wheel-tooltip"
              style={{
                left: `${Math.min(86, Math.max(14, (active.x / WIDTH) * 100))}%`,
              }}
            >
              <strong>{Number(active.value.toFixed(1))}</strong>
              <span>{formatPeriod(active.period, range)}</span>
            </div>
          )}
        </div>
      )}

      <div className="wheel-table" tabIndex={0} role="region" aria-label="All scores">
        <table>
          <thead>
            <tr>
              <th scope="col">Period</th>
              {WHEEL_AREAS.map(({ key, label }) => (
                <th key={key} scope="col">{label}</th>
              ))}
              <th scope="col">Average</th>
            </tr>
          </thead>
          <tbody>
            {periods.map((period) => (
              <tr
                key={period.start}
                className={period.start === selectedStart ? "selected" : ""}
              >
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={period.start === selectedStart}
                    onClick={() => onSelect(period.start)}
                  >
                    {formatPeriod(period, range)}
                  </button>
                </th>
                {WHEEL_AREAS.map(({ key }) => (
                  <td key={key}>{period.scores[key] ?? "–"}</td>
                ))}
                <td>{getAverage(period.scores)?.toFixed(1) ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="wheel-note">Select a period to see its wheel.</p>
    </section>
  );
}
