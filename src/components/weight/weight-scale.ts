import type { Weight } from "@/lib/domain";

export type Plot = { left: number; right: number; top: number; bottom: number };
export type ChartPoint = Weight & { x: number; y: number };
export type ChartTick = { kg: number; y: number };

const STEPS = [0.5, 1, 2, 5, 10, 20, 50];
const MAX_INTERVALS = 4;

/** Places weights by date, so that a gap of days is a gap in the chart. */
export function chartScale(
  weights: readonly Weight[],
  plot: Plot,
): { points: ChartPoint[]; ticks: ChartTick[] } {
  if (weights.length === 0) return { points: [], ticks: [] };
  const kgs = weights.map((weight) => weight.kg);
  const [low, high] = [Math.min(...kgs), Math.max(...kgs)];
  const step = STEPS.find((size) => (high - low) / size <= MAX_INTERVALS - 1) ?? 100;
  const min = Math.floor(low / step) * step;
  const max = Math.max(Math.ceil(high / step) * step, min + step);

  const times = weights.map((weight) => Date.parse(weight.day));
  const [from, to] = [Math.min(...times), Math.max(...times)];
  const yOf = (kg: number) => plot.bottom - ((kg - min) / (max - min)) * (plot.bottom - plot.top);
  return {
    points: weights.map((weight, index) => ({
      ...weight,
      x:
        to === from
          ? plot.right
          : plot.left + (((times[index] ?? from) - from) / (to - from)) * (plot.right - plot.left),
      y: yOf(weight.kg),
    })),
    ticks: Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => ({
      kg: min + index * step,
      y: yOf(min + index * step),
    })),
  };
}
