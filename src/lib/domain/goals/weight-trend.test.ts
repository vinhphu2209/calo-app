import { expect, it } from "vitest";

import { addDays, type DayKey } from "../time";
import type { Weight } from "./schema";
import { weeklyPace, withAverages } from "./weight-trend";

const START = "2026-12-01" as DayKey;
const on = (offset: number, kg: number): Weight => ({ day: addDays(START, offset), kg });

it("averages the weighings of the seven days up to each day", () => {
  const averages = withAverages([on(0, 70), on(3, 71), on(6, 72), on(7, 73), on(30, 60)]);
  expect(averages.map(({ average }) => average)).toEqual([70, 70.5, 71, 72, 60]);
});

it("tells the pace per week", () => {
  const weights = [0, 7, 14, 21].map((offset) => on(offset, 70 - offset / 14));
  expect(weeklyPace(weights)).toBeCloseTo(-0.5);
});

it("is not misled by one unusual last day", () => {
  const steady = Array.from({ length: 21 }, (_, offset) => on(offset, 70));
  const pace = weeklyPace([...steady, on(21, 72)]);
  // From the first to the last day it would be 0.67.
  expect(pace).toBeGreaterThan(0);
  expect(pace).toBeLessThan(0.2);
});

it("says nothing about the pace with little data", () => {
  expect(weeklyPace([])).toBeNull();
  expect(weeklyPace([on(0, 70), on(7, 70), on(21, 70)])).toBeNull();
  expect(weeklyPace([on(0, 70), on(1, 70), on(2, 70), on(13, 70)])).toBeNull();
});
