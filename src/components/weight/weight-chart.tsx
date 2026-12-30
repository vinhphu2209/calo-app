"use client";

import { type PointerEvent, type ReactElement, useState } from "react";

import {
  addDays,
  type DayKey,
  formatNumber,
  formatQuantity,
  PACE_MIN_COUNT,
  shortDate,
  weeklyPace,
  type Weight,
  type WeightPoint,
  withAverages,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

import { chartScale } from "./weight-scale";

const WIDTH = 340;
const HEIGHT = 170;
const PLOT = { left: 34, right: WIDTH - 10, top: 10, bottom: HEIGHT - 24 };

const RANGES = [
  { label: "30 ngày", days: 30 },
  { label: "90 ngày", days: 90 },
  { label: "Tất cả", days: null },
] as const;

const oneDecimal = (kg: number): string => formatNumber(kg, 1);

export type WeightChartProps = {
  /** Oldest first. */
  weights: readonly Weight[];
  today: DayKey;
};

export function WeightChart({ weights, today }: WeightChartProps): ReactElement {
  const [days, setDays] = useState<number | null>(30);
  const from = days === null ? null : addDays(today, 1 - days);
  const points = withAverages(weights).filter(({ day }) => from === null || day >= from);
  return (
    <figure className="flex flex-col gap-3 rounded-2xl border bg-card p-3">
      <div role="group" aria-label="Khoảng thời gian" className="grid grid-cols-3 gap-2">
        {RANGES.map((range) => (
          <button
            key={range.label}
            type="button"
            aria-pressed={days === range.days}
            onClick={() => setDays(range.days)}
            className={cn(
              "h-11 rounded-xl border text-sm",
              days === range.days && "border-primary font-medium text-primary",
            )}
          >
            {range.label}
          </button>
        ))}
      </div>
      {points.length > 1 ? (
        <Trend points={points} />
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Chưa đủ hai lần cân trong khoảng này.
        </p>
      )}
      <p className="px-1 text-sm">{paceText(weeklyPace(points))}</p>
    </figure>
  );
}

function paceText(pace: number | null): string {
  if (pace === null) {
    return `Cân ít nhất ${PACE_MIN_COUNT} lần trong 2 tuần trở lên thì app tính được kg mỗi tuần.`;
  }
  const size = oneDecimal(Math.abs(pace));
  if (size === "0") return "Gần như không đổi trong khoảng này.";
  return `${pace < 0 ? "Giảm" : "Tăng"} khoảng ${size} kg mỗi tuần.`;
}

/** The average as a line, each weighing as a dot. Touch it to read a day. */
function Trend({ points: weights }: { points: readonly WeightPoint[] }): ReactElement | null {
  const [picked, setPicked] = useState<DayKey | null>(null);
  const { points, ticks } = chartScale(weights, PLOT);
  const last = points.at(-1);
  const first = points[0];
  if (!first || !last) return null;
  const shown = points.find((point) => point.day === picked) ?? last;

  function pick(event: PointerEvent<SVGSVGElement>): void {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const nearest = points.toSorted((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    setPicked(nearest?.day ?? null);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 px-1 pb-2 text-sm tabular-nums">
        <span className="text-muted-foreground">{shortDate(shown.day)}</span>
        <span className="text-muted-foreground">
          <span className="text-lg font-semibold text-foreground">
            {formatQuantity(shown.kg)} kg
          </span>{" "}
          · trung bình {oneDecimal(shown.average)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Trung bình 7 ngày từ ${oneDecimal(first.average)} kg ngày ${shortDate(first.day)} đến ${oneDecimal(last.average)} kg ngày ${shortDate(last.day)}`}
        className="w-full touch-pan-y select-none"
        onPointerDown={pick}
        onPointerMove={pick}
      >
        {ticks.map(({ kg, y }) => (
          <g key={kg}>
            <line x1={PLOT.left} x2={PLOT.right} y1={y} y2={y} className="stroke-border" />
            <text
              x={PLOT.left - 6}
              y={y + 4}
              textAnchor="end"
              className="fill-muted-foreground text-[11px] tabular-nums"
            >
              {formatQuantity(kg)}
            </text>
          </g>
        ))}
        <line
          x1={shown.x}
          x2={shown.x}
          y1={PLOT.top}
          y2={PLOT.bottom}
          className="stroke-muted-foreground/40"
        />
        {points.map(({ day, x, y }) => (
          <circle key={day} cx={x} cy={y} r={2.5} className="fill-muted-foreground" />
        ))}
        <polyline
          points={points.map(({ x, averageY }) => `${x},${averageY}`).join(" ")}
          fill="none"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="stroke-primary"
        />
        <circle
          cx={shown.x}
          cy={shown.y}
          r={5}
          strokeWidth={2}
          className="fill-muted-foreground stroke-card"
        />
        <text
          x={PLOT.left}
          y={HEIGHT - 6}
          className="fill-muted-foreground text-[11px] tabular-nums"
        >
          {shortDate(first.day)}
        </text>
        <text
          x={PLOT.right}
          y={HEIGHT - 6}
          textAnchor="end"
          className="fill-muted-foreground text-[11px] tabular-nums"
        >
          {shortDate(last.day)}
        </text>
      </svg>
      <ul className="flex justify-center gap-5 pt-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-primary" />
          Trung bình 7 ngày
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-1.5 rounded-full bg-muted-foreground" />
          Mỗi lần cân
        </li>
      </ul>
    </div>
  );
}
