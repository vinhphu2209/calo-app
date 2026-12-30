import { addDays } from "../time";
import type { Weight } from "./schema";

/** A weighing with the mean of the weighings of the seven days up to it. */
export type WeightPoint = Weight & { average: number };

const AVERAGE_DAYS = 7;
/** Water alone moves the weight by a kilogram, so less than this says nothing about the pace. */
export const PACE_MIN_COUNT = 4;
export const PACE_MIN_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

export function withAverages(weights: readonly Weight[]): WeightPoint[] {
  return weights.map((weight) => {
    const from = addDays(weight.day, 1 - AVERAGE_DAYS);
    const near = weights.filter(({ day }) => day >= from && day <= weight.day);
    return { ...weight, average: mean(near.map(({ kg }) => kg)) };
  });
}

/**
 * Kilograms per week, from the line that fits all weighings best, so that one unusual day at the
 * start or the end does not decide. Null when there are too few of them.
 */
export function weeklyPace(weights: readonly Weight[]): number | null {
  const days = weights.map(({ day }) => Date.parse(day) / DAY_MS);
  const span = Math.max(...days) - Math.min(...days);
  if (weights.length < PACE_MIN_COUNT || span < PACE_MIN_DAYS) return null;
  const middle = mean(days);
  const average = mean(weights.map(({ kg }) => kg));
  let shared = 0;
  let spread = 0;
  weights.forEach(({ kg }, index) => {
    const distance = (days[index] ?? middle) - middle;
    shared += distance * (kg - average);
    spread += distance * distance;
  });
  return (shared / spread) * 7;
}
