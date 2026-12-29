import { expect, it } from "vitest";

import { formatAmount, formatNumber } from "./number";
import { type CountedFood, sumDay } from "./totals";

const chicken: CountedFood = {
  name: "Chicken",
  nutrients: { kcal: 165, protein: 31, fat: 3.6 },
  isAnimal: true,
  price: 15_000,
  quantity: 2,
  eaten: 0.5,
};
const rice: CountedFood = {
  name: "Rice",
  nutrients: { kcal: 130, protein: 2.5, carbs: 28 },
  isAnimal: false,
  price: null,
  quantity: 4,
  eaten: 4,
};

it("adds up the day and what is eaten of it", () => {
  const { nutrients } = sumDay([chicken, rice]);
  expect(nutrients.kcal).toEqual({ total: 850, eaten: 602.5, missing: [] });
  expect(nutrients.protein.total).toBeCloseTo(72);
});

it("reports unknown values instead of counting them as 0", () => {
  const { nutrients, cost } = sumDay([chicken, rice]);
  expect(nutrients.carbs).toEqual({ total: 112, eaten: 112, missing: ["Chicken"] });
  expect(nutrients.leucine.missing).toEqual(["Chicken", "Rice"]);
  expect(cost).toEqual({ total: 30_000, missing: ["Rice"] });
});

it("gives the share of animal protein", () => {
  expect(sumDay([chicken, rice]).animalProteinPct).toBeCloseTo((62 / 72) * 100);
  expect(sumDay([]).animalProteinPct).toBeNull();
});

it("formats numbers the Vietnamese way", () => {
  expect(formatNumber(1866.3)).toBe("1.866");
  expect(formatNumber(0.625, 2)).toBe("0,63");
  expect(formatNumber(-0.001, 1)).toBe("0");
  expect([formatAmount(228.7), formatAmount(35.02), formatAmount(0.14)]).toEqual([
    "229",
    "35",
    "0,14",
  ]);
});
