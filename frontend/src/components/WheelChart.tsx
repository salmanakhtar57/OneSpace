import { useId, useState, type MouseEvent } from "react";

import type { WheelArea, WheelScores } from "../types/api";
import { LOW_SCORE, MAX_SCORE, WHEEL_AREAS } from "../wheel";

const SIZE = 480;
const CENTER = SIZE / 2;
const RADIUS = 184;
const SLICE = 360 / WHEEL_AREAS.length;

// Angles are in degrees, clockwise from the top.
function point(angle: number, radius: number): string {
  const radians = (angle * Math.PI) / 180;
  const x = CENTER + radius * Math.sin(radians);
  const y = CENTER - radius * Math.cos(radians);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function slicePath(index: number, score: number): string {
  const radius = (score / MAX_SCORE) * RADIUS;
  const start = index * SLICE;
  return `M${CENTER} ${CENTER}L${point(start, radius)}A${radius} ${radius} 0 0 1 ${point(start + SLICE, radius)}Z`;
}

// Labels on the lower half run the other way, so they are not upside down.
function labelPath(index: number): string {
  const middle = (index + 0.5) * SLICE;
  const flipped = middle > 120 && middle < 240;
  const radius = RADIUS + (flipped ? 30 : 17);
  const from = flipped ? middle + 30 : middle - 30;
  const to = flipped ? middle - 30 : middle + 30;
  return `M${point(from, radius)}A${radius} ${radius} 0 0 ${flipped ? 0 : 1} ${point(to, radius)}`;
}

interface Target {
  index: number;
  score: number;
}

interface WheelChartProps {
  scores: WheelScores;
  // Without this the wheel is read-only.
  onScore?: (area: WheelArea, score: number) => void;
}

export function WheelChart({ scores, onScore }: WheelChartProps) {
  const id = useId();
  const [hovered, setHovered] = useState<Target | null>(null);

  const values = WHEEL_AREAS.map(({ key }) => scores[key]);
  const complete = values.every((value) => value !== undefined);
  const hasLow = values.some((value) => value !== undefined && value <= LOW_SCORE);
  // Once every area has a score, only the low ones keep their colour.
  const highlightLow = complete && hasLow;

  function getTarget(event: MouseEvent<SVGCircleElement>): Target {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    const distance = Math.hypot(x, y) / (box.width / 2);

    return {
      index: Math.min(Math.floor(angle / SLICE), WHEEL_AREAS.length - 1),
      score: Math.min(MAX_SCORE, Math.max(1, Math.ceil(distance * MAX_SCORE))),
    };
  }

  const preview = onScore ? hovered : null;

  const summary = WHEEL_AREAS.map(
    ({ key, label }) => `${label} ${scores[key] ?? "not scored"}`,
  ).join(", ");

  return (
    <svg
      className="wheel-chart"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={`Wheel of life. ${summary}.`}
    >
      <circle className="wheel-disc" cx={CENTER} cy={CENTER} r={RADIUS + 8} />

      {WHEEL_AREAS.map(({ key, color }, index) => {
        const score = scores[key];
        if (score === undefined) return null;

        const muted = highlightLow && score > LOW_SCORE;
        return (
          <path
            key={key}
            className={`wheel-slice${muted ? " muted" : ""}`}
            d={slicePath(index, score)}
            fill={muted ? undefined : color}
          />
        );
      })}

      {preview && (
        <path
          className="wheel-preview"
          d={slicePath(preview.index, preview.score)}
        />
      )}

      {WHEEL_AREAS.map(({ key }, index) => (
        <path
          key={key}
          className={`wheel-divider${index % 3 === 0 ? " strong" : ""}`}
          d={`M${CENTER} ${CENTER}L${point(index * SLICE, RADIUS)}`}
        />
      ))}

      {WHEEL_AREAS.map(({ key, label, ink }, index) => {
        const isPreview = preview?.index === index;
        const score = isPreview ? preview.score : scores[key];
        const middle = (index + 0.5) * SLICE;
        // High scores leave no room outside the slice, so they go inside it.
        const inside = score !== undefined && score >= 9;
        const muted = highlightLow && (score ?? 0) > LOW_SCORE;
        const radius =
          ((score ?? 0) / MAX_SCORE) * RADIUS + (inside ? -20 : 18);
        const [x, y] = point(middle, radius).split(" ");

        return (
          <g key={key}>
            <path id={`${id}-${key}`} d={labelPath(index)} fill="none" />
            <text className={`wheel-label${muted ? " muted" : ""}`}>
              <textPath
                href={`#${id}-${key}`}
                startOffset="50%"
                textAnchor="middle"
              >
                {label}
              </textPath>
            </text>

            {score !== undefined && (
              <text
                className="wheel-score"
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill={inside && !muted && !isPreview ? ink : undefined}
              >
                {score}
              </text>
            )}
          </g>
        );
      })}

      <circle className="wheel-hub" cx={CENTER} cy={CENTER} r="6" />

      {onScore && (
        <circle
          className="wheel-hit-area"
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          onPointerMove={(event) => {
            if (event.pointerType !== "touch") setHovered(getTarget(event));
          }}
          onPointerLeave={() => setHovered(null)}
          onClick={(event) => {
            const { index, score } = getTarget(event);
            setHovered(null);
            onScore(WHEEL_AREAS[index].key, score);
          }}
        />
      )}
    </svg>
  );
}
