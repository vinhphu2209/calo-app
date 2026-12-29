import { z } from "zod";

/** Calendar day in Asia/Ho_Chi_Minh, e.g. "2026-12-29". */
export type DayKey = string & { readonly __brand: "DayKey" };

// Vietnam has had a fixed UTC+7 offset without daylight saving since 1975.
const OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const DayKeySchema = z.iso.date().transform((value) => value as DayKey);

export function dayKeyOf(instant: Date): DayKey {
  return new Date(instant.getTime() + OFFSET_MS).toISOString().slice(0, 10) as DayKey;
}

export function addDays(day: DayKey, count: number): DayKey {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS)
    .toISOString()
    .slice(0, 10) as DayKey;
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(day: DayKey): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** The seven days, Monday first, of the week that contains the day. */
export function weekOf(day: DayKey): DayKey[] {
  const monday = addDays(day, -weekdayIndex(day));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"] as const;

export function weekdayName(day: DayKey): string {
  return WEEKDAYS[weekdayIndex(day)] ?? "";
}

/** @example shortDate("2026-12-29") // "29/12" */
export function shortDate(day: DayKey): string {
  return `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
}

/** When food is marked as eaten: now, or noon of a day that is not today. */
export function eatenTimeOn(day: DayKey, now: Date): string {
  return dayKeyOf(now) === day ? now.toISOString() : `${day}T05:00:00.000Z`;
}
