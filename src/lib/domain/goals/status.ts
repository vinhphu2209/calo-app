import type { Range } from "./schema";

export type RangeStatus = "low" | "ok" | "high";

export function statusOf(value: number, range: Range | undefined): RangeStatus | null {
  if (!range || (range.min === null && range.max === null)) return null;
  if (range.min !== null && value < range.min) return "low";
  if (range.max !== null && value > range.max) return "high";
  return "ok";
}
