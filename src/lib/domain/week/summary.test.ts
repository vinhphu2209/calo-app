import { describe, expect, it } from "vitest";

import type { DayPortion } from "../day";
import type { Food } from "../foods";
import { type DatedGoal, DEFAULT_GOAL, type Profile, type Weight } from "../goals";
import { NUTRIENT_KEYS } from "../nutrition";
import { type DayKey, weekOf } from "../time";
import { summarizeWeek } from "./summary";

const WEEK = weekOf("2026-12-29" as DayKey);

const chicken: Food = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Chicken",
  category: "protein",
  unit: "lạng",
  nutrients: { kcal: 200, protein: 30, fat: 5, leucine: 2000 },
  isAnimal: true,
  price: 20_000,
  dailyMax: null,
  isArchived: false,
};

const rice: Food = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Rice",
  category: "carbs",
  unit: "lạng",
  nutrients: { kcal: 100, protein: 10, carbs: 20, fibre: 2 },
  isAnimal: false,
  price: 5_000,
  dailyMax: null,
  isArchived: false,
};

const greens: Food = {
  id: "00000000-0000-4000-8000-000000000003",
  name: "Greens",
  category: "vegetable",
  unit: "lạng",
  nutrients: { kcal: 50, fibre: 5, potassium: 500 },
  isAnimal: false,
  price: null,
  dailyMax: null,
  isArchived: false,
};

const foods: Food[] = [chicken, rice, greens];

const profile: Profile = { sex: "male", birthYear: 1996, heightCm: 175, targets: {} };
const goals: DatedGoal[] = [{ ...DEFAULT_GOAL, effectiveFrom: "2026-12-01" as DayKey }];
const weights: Weight[] = [{ day: "2026-12-01" as DayKey, kg: 70 }];
const body = { profile, goals, weights };

function portion(
  day: DayKey,
  food: Food,
  quantity: number,
  eatenAt: string | null = null,
): DayPortion {
  return { day, foodId: food.id, quantity, expression: null, eatenAt };
}

describe("summarizeWeek", () => {
  it("handles an empty week with null averages and no food rows", () => {
    const result = summarizeWeek({ week: WEEK, portions: [], foods, body });

    expect(result.days).toHaveLength(7);
    expect(result.days.every((day) => !day.hasFood)).toBe(true);
    expect(result.days.every((day) => day.totals.nutrients.kcal.total === 0)).toBe(true);
    expect(result.days.every((day) => day.targets !== null)).toBe(true);

    expect(result.averages.daysWithFood).toBe(0);
    for (const key of NUTRIENT_KEYS) {
      expect(result.averages.nutrients[key]).toBeNull();
    }
    expect(result.averages.animalProteinPct).toBeNull();
    expect(result.averages.cost).toBeNull();
    expect(result.averages.ranges).toEqual({});
    expect(result.foods).toEqual([]);
  });

  it("excludes empty days from nutrient, cost, and animal protein averages", () => {
    // 6 logged days, Wednesday (index 2) is empty.
    // Logged days 0, 1, 3: 3 chicken (600 kcal, 90 g protein, 60k) + 2 rice (200 kcal, 20 g, 10k)
    //   -> 800 kcal, 110 g protein, 40 g carbs, 70_000 VND, animal = 90/110 * 100
    // Logged days 4, 5, 6: 2 chicken (400 kcal, 60 g protein, 40k) + 4 rice (400 kcal, 40 g, 20k)
    //   -> 800 kcal, 100 g protein, 80 g carbs, 60_000 VND, animal = 60%
    const portions: DayPortion[] = [
      ...[0, 1, 3].flatMap((index) => [
        portion(WEEK[index]!, chicken, 3),
        portion(WEEK[index]!, rice, 2),
      ]),
      ...[4, 5, 6].flatMap((index) => [
        portion(WEEK[index]!, chicken, 2),
        portion(WEEK[index]!, rice, 4),
      ]),
    ];

    const result = summarizeWeek({ week: WEEK, portions, foods, body });

    expect(result.days[2]!.hasFood).toBe(false);
    expect(result.days[2]!.totals.nutrients.kcal.total).toBe(0);
    expect(result.averages.daysWithFood).toBe(6);

    // Divided by 6 logged days, not 7.
    expect(result.averages.nutrients.kcal).toBe(800);
    expect(result.averages.nutrients.protein).toBe(105);
    expect(result.averages.nutrients.carbs).toBe(60);
    expect(result.averages.cost).toBe(65_000);
    expect(result.averages.animalProteinPct).toBeCloseTo(((90 / 110) * 100 + 60) / 2);
  });

  it("sums daily portions, ignores other weeks, and skips 0-protein days for animal share", () => {
    const portions: DayPortion[] = [
      // Outside the week: must be ignored.
      portion("2026-12-27" as DayKey, chicken, 10),
      // Monday: two portions of chicken (0.5 eaten + 1.5 planned = 2) -> 400 kcal, 60 g animal protein (100%)
      portion(WEEK[0]!, chicken, 0.5, "2026-12-28T05:00:00.000Z"),
      portion(WEEK[0]!, chicken, 1.5),
      // Tuesday: only greens -> 100 kcal, 0 protein (animalProteinPct is null)
      portion(WEEK[1]!, greens, 2),
    ];

    const result = summarizeWeek({ week: WEEK, portions, foods, body });

    expect(result.averages.daysWithFood).toBe(2);
    expect(result.days[0]!.totals.nutrients.kcal.total).toBe(400);
    expect(result.days[0]!.totals.nutrients.kcal.eaten).toBe(100);
    expect(result.days[1]!.totals.nutrients.kcal.total).toBe(100);
    expect(result.days[1]!.totals.animalProteinPct).toBeNull();

    expect(result.averages.nutrients.kcal).toBe(250);
    expect(result.averages.nutrients.protein).toBe(30);
    // Only Monday had protein, so average animal share is 100%.
    expect(result.averages.animalProteinPct).toBe(100);
    expect(result.averages.cost).toBe(20_000);
  });

  it("builds food rows ordered by most days used first, then category and name", () => {
    const portions: DayPortion[] = [
      // Rice used 3 days (Mon, Tue, Thu)
      portion(WEEK[0]!, rice, 0.1),
      portion(WEEK[1]!, rice, 0.2),
      portion(WEEK[3]!, rice, 1),
      // Chicken used 2 days (Mon, Wed)
      portion(WEEK[0]!, chicken, 2),
      portion(WEEK[2]!, chicken, 1.5),
      // Greens used 2 days (Tue, Thu) -> same daysUsed as chicken, comes after protein category
      portion(WEEK[1]!, greens, 1),
      portion(WEEK[3]!, greens, 1),
    ];

    const result = summarizeWeek({ week: WEEK, portions, foods, body });

    expect(result.foods.map((row) => row.food.name)).toEqual(["Rice", "Chicken", "Greens"]);
    expect(result.foods[0]).toMatchObject({
      daysUsed: 3,
      totalQuantity: 1.3,
      quantities: [0.1, 0.2, null, 1, null, null, null],
    });
    expect(result.foods[1]).toMatchObject({
      daysUsed: 2,
      totalQuantity: 3.5,
      quantities: [2, null, 1.5, null, null, null, null],
    });
  });

  it("uses each day's targets and averages target ranges over logged days", () => {
    const changingBody = {
      profile,
      goals,
      weights: [
        { day: "2026-12-01" as DayKey, kg: 70 },
        { day: WEEK[3]!, kg: 80 },
      ],
    };
    const portions: DayPortion[] = [
      portion(WEEK[0]!, chicken, 2), // weight 70 -> protein target 140 (min 112, max 168)
      portion(WEEK[3]!, chicken, 2), // weight 80 -> protein target 160 (min 128, max 192)
    ];

    const result = summarizeWeek({ week: WEEK, portions, foods, body: changingBody });

    expect(result.days[0]!.targets?.protein).toBe(140);
    expect(result.days[3]!.targets?.protein).toBe(160);
    expect(result.averages.ranges.protein).toEqual({ min: 120, max: 180 });
    expect(result.averages.ranges.sodium).toEqual({ min: null, max: 2300 });
    expect(result.averages.ranges.leucine).toEqual({ min: (39 * 70 + 39 * 80) / 2, max: null });
  });

  it("leaves targets null and average ranges empty when profile is missing", () => {
    const portions: DayPortion[] = [portion(WEEK[0]!, chicken, 2)];
    const result = summarizeWeek({
      week: WEEK,
      portions,
      foods,
      body: { profile: null, goals, weights },
    });

    expect(result.days.every((day) => day.targets === null)).toBe(true);
    expect(result.averages.ranges).toEqual({});
  });
});
