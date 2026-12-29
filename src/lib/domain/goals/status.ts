import type { Range } from "./schema";

export type RangeStatus = "low" | "ok" | "high";

/**
 * Compares a value with a range. When some foods lack data (`isPartial`), the value is only the
 * least that it can be: it can prove "too high", or "enough" when there is no maximum. Anything
 * else is unknown, which is null.
 */
export function statusOf(
  value: number,
  range: Range | undefined,
  isPartial = false,
): RangeStatus | null {
  if (!range || (range.min === null && range.max === null)) return null;
  if (range.max !== null && value > range.max) return "high";
  if (range.min !== null && value < range.min) return isPartial ? null : "low";
  return isPartial && range.max !== null ? null : "ok";
}
