import { expect, it } from "vitest";

import type { Food } from "../foods";
import { sumDay } from "../nutrition";
import { countItems } from "./lines";

it("adds up a template, and tells which foods lack data", () => {
  const rice: Food = {
    id: "1",
    name: "Rice",
    category: "carbs",
    unit: "lạng",
    nutrients: { kcal: 130 },
    isAnimal: false,
    price: null,
    dailyMax: null,
    isArchived: false,
  };
  const items = [
    { foodId: "1", quantity: 2 },
    { foodId: "gone", quantity: 9 },
  ];
  const { kcal, protein } = sumDay(countItems(items, [rice])).nutrients;
  expect(kcal).toEqual({ total: 260, eaten: 0, missing: [] });
  expect(protein.missing).toEqual(["Rice"]);
});
