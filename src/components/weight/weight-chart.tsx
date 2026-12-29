"use client";

import { type PointerEvent, type ReactElement, useState } from "react";

import { type DayKey, formatQuantity, shortDate, type Weight } from "@/lib/domain";

import { chartScale } from "./weight-scale";

const WIDTH = 340;
const HEIGHT = 170;
const PLOT = { left: 34, right: WIDTH - 10, top: 10, bottom: HEIGHT - 24 };

/** Trend line. Touch it to read a day; the list below has the same numbers. */
export function WeightChart({ weights }: { weights: readonly Weight[] }): ReactElement | null {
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
    <figure className="rounded-2xl border bg-card p-3">
      <figcaption className="flex items-baseline justify-between px-1 pb-2">
        <span className="text-sm text-muted-foreground">{shortDate(shown.day)}</span>
        <span className="text-lg font-semibold tabular-nums">{formatQuantity(shown.kg)} kg</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Cân nặng từ ${formatQuantity(first.kg)} kg ngày ${shortDate(first.day)} đến ${formatQuantity(last.kg)} kg ngày ${shortDate(last.day)}`}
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
        <polyline
          points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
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
          className="fill-primary stroke-card"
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
    </figure>
  );
}
