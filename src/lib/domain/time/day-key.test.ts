import { expect, it } from "vitest";

import {
  addDays,
  type DayKey,
  dayKeyOf,
  DayKeySchema,
  shortDate,
  weekdayName,
  weekOf,
} from "./day-key";

it("uses the calendar of Vietnam", () => {
  expect(dayKeyOf(new Date("2026-12-28T16:59:59Z"))).toBe("2026-12-28");
  expect(dayKeyOf(new Date("2026-12-28T17:00:00Z"))).toBe("2026-12-29");
});

it("moves across months and years", () => {
  expect(addDays("2026-12-31" as DayKey, 1)).toBe("2027-01-01");
});

it("starts the week on Monday", () => {
  const week = weekOf("2027-01-03" as DayKey);
  expect([week[0], week[6]]).toEqual(["2026-12-28", "2027-01-03"]);
  expect(weekdayName("2027-01-03" as DayKey)).toBe("Chủ nhật");
  expect(shortDate("2027-01-03" as DayKey)).toBe("3/1");
});

it("rejects a day that does not exist", () => {
  expect(DayKeySchema.safeParse("2026-02-30").success).toBe(false);
});
