import { expect, it } from "vitest";

import type { Food } from "../foods";
import { type CountedFood, sumDay } from "../nutrition";
import { budgetOf } from "./budget";
import type { Targets } from "./targets";

const targets = { kcal: 1000, protein: 100 } as Targets;
const chicken: Food = {
  id: "1",
  name: "Chicken",
  category: "protein",
  unit: "lạng",
  nutrients: { kcal: 160, protein: 30 },
  isAnimal: true,
  price: null,
  dailyMax: null,
  isArchived: false,
};
const counted = (food: Food, quantity: number): CountedFood => ({ ...food, quantity, eaten: 0 });
const rice = { ...chicken, name: "Rice", nutrients: { kcal: 130, protein: 3 } };

it("tells what is left after the food, and how much of it reaches the goal", () => {
  const totals = sumDay([counted(rice, 4)]);
  const { kcal, protein } = budgetOf(totals, targets, chicken, { current: 0, next: 2 });
  expect(kcal).toEqual({ left: 160, isPartial: false, fill: 3 });
  // 88 g to go: 2.9 is 87 g, so 2.95.
  expect(protein).toEqual({ left: 28, isPartial: false, fill: 2.95 });
});

it("replaces what the day has of the food", () => {
  const totals = sumDay([counted(rice, 4), counted(chicken, 1)]);
  expect(budgetOf(totals, targets, chicken, { current: 1, next: 4 }).kcal).toEqual({
    left: -160,
    isPartial: false,
    fill: 3,
  });
});

it("goes by half pieces, and not above the daily maximum", () => {
  const piece = { ...chicken, unit: "quả", nutrients: { kcal: 70, protein: 0 } };
  const nothing = sumDay([]);
  const change = { current: 0, next: 0 };
  expect(budgetOf(nothing, targets, piece, change).kcal.fill).toBe(14);
  expect(budgetOf(nothing, targets, piece, change).protein.fill).toBeNull();
  expect(budgetOf(nothing, targets, { ...piece, dailyMax: 3 }, change).kcal.fill).toBeNull();
});

it("does not offer to reach the protein goal above the calories", () => {
  const { kcal, protein } = budgetOf(sumDay([]), targets, rice, { current: 0, next: 1 });
  expect(kcal.fill).toBe(7.65);
  expect(protein).toEqual({ left: 97, isPartial: false, fill: null });
});

it("does not count what is unknown as 0", () => {
  const unknown = { ...chicken, name: "Soup", nutrients: { protein: 5 } };
  const change = { current: 0, next: 1 };
  expect(budgetOf(sumDay([]), targets, unknown, change).kcal).toEqual({
    left: null,
    isPartial: false,
    fill: null,
  });
  expect(budgetOf(sumDay([counted(unknown, 1)]), targets, chicken, change).kcal).toEqual({
    left: 840,
    isPartial: true,
    fill: null,
  });
});

it("offers nothing when the goal is reached", () => {
  const totals = sumDay([counted(rice, 10)]);
  const { kcal } = budgetOf(totals, targets, chicken, { current: 0, next: 0 });
  expect(kcal).toMatchObject({ left: -300, fill: null });
});
