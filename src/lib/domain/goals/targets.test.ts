import { describe, expect, it } from "vitest";

import type { DayKey } from "../time";
import type { DatedGoal, Profile } from "./schema";
import { DEFAULT_GOAL } from "./schema";
import { statusOf } from "./status";
import { computeTargets, inForceOn, targetsOn } from "./targets";

// Fictional person: BMR = 700 + 1093.75 − 150 + 5 = 1648.75.
const profile: Profile = { sex: "male", birthYear: 1996, heightCm: 175, targets: {} };
const day = "2026-12-29" as DayKey;

describe("computeTargets", () => {
  it("follows the formulas of the sheet when cutting", () => {
    const targets = computeTargets(profile, DEFAULT_GOAL, 70, day);
    expect(targets.bmr).toBeCloseTo(1648.75);
    expect(targets.tdee).toBeCloseTo(2143.375);
    expect(targets.kcal).toBeCloseTo(1929.04, 1);
    expect(targets.protein).toBe(140);
    expect(targets.fat).toBeCloseTo(53.58, 1);
    // Protein, fat and carbs add up to the goal.
    expect(4 * targets.protein + 9 * targets.fat + 4 * targets.carbs).toBeCloseTo(targets.kcal);
  });

  it("adds when bulking and ignores the percentage when maintaining", () => {
    const kcal = (mode: "bulk" | "maintain") =>
      computeTargets(profile, { ...DEFAULT_GOAL, mode }, 70, day).kcal;
    expect(kcal("bulk")).toBeCloseTo(2143.375 * 1.1);
    expect(kcal("maintain")).toBeCloseTo(2143.375);
  });

  it("uses the other constant for women", () => {
    const targets = computeTargets({ ...profile, sex: "female" }, DEFAULT_GOAL, 70, day);
    expect(targets.bmr).toBeCloseTo(1482.75);
  });

  it("scales amino acids with the weight and lets the user replace a range", () => {
    const { ranges } = computeTargets(
      { ...profile, targets: { fibre: { min: 25, max: null } } },
      DEFAULT_GOAL,
      70,
      day,
    );
    expect(ranges.leucine).toEqual({ min: 2730, max: null });
    expect(ranges.fibre).toEqual({ min: 25, max: null });
  });
});

describe("targetsOn", () => {
  const goals: DatedGoal[] = [
    { ...DEFAULT_GOAL, effectiveFrom: "2026-12-20" as DayKey },
    { ...DEFAULT_GOAL, mode: "bulk", effectiveFrom: "2026-12-28" as DayKey },
  ];
  const weights = [{ day: "2026-12-01" as DayKey, kg: 70 }];

  it("uses the goal in force on the day", () => {
    const on = (key: string) => targetsOn(key as DayKey, { profile, goals, weights })?.kcal;
    expect(on("2026-12-27")).toBeCloseTo(1929.04, 1);
    expect(on("2026-12-28")).toBeCloseTo(2357.71, 1);
  });

  it("uses the first entry for earlier days", () => {
    expect(inForceOn(goals, "2020-01-01" as DayKey, (goal) => goal.effectiveFrom)).toBe(goals[0]);
  });

  it("is null without a weight", () => {
    expect(targetsOn(day, { profile, goals, weights: [] })).toBeNull();
  });
});

it("compares a value with a range", () => {
  expect(statusOf(1, { min: 2, max: 3 })).toBe("low");
  expect(statusOf(2, { min: 2, max: 3 })).toBe("ok");
  expect(statusOf(4, { min: null, max: 3 })).toBe("high");
  expect(statusOf(4, undefined)).toBeNull();
});

it("does not judge a partly known value unless it proves something", () => {
  const partial = (value: number, min: number | null, max: number | null) =>
    statusOf(value, { min, max }, true);
  expect(partial(1, 2, 3)).toBeNull();
  expect(partial(2.5, 2, 3)).toBeNull();
  expect(partial(0, null, 3)).toBeNull();
  expect(partial(4, 2, 3)).toBe("high");
  expect(partial(4, 2, null)).toBe("ok");
});
