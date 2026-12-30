import { expect, it } from "vitest";

import type { Food } from "../foods";
import type { DayKey } from "../time";
import { fillSources, planItems } from "./fill";
import type { FoodPortions } from "./lines";

const DAY = "2026-12-30" as DayKey;
const food = (id: string, isArchived = false): Food => ({
  id,
  name: id,
  category: "other",
  unit: "lạng",
  nutrients: {},
  isAnimal: false,
  price: null,
  dailyMax: null,
  isArchived,
});
const eat = (foodId: string, quantity: number): FoodPortions => ({
  [foodId]: [{ quantity, expression: null, eatenAt: "2026-12-29T05:00:00.000Z" }],
});

it("offers the day before, a week ago and the templates, without hidden foods", () => {
  const items = [
    { foodId: "rice", quantity: 2 },
    { foodId: "old", quantity: 1 },
  ];
  const sources = fillSources({
    day: DAY,
    days: { "2026-12-29": { ...eat("rice", 3), ...eat("old", 1) }, "2026-12-23": {} },
    foods: [food("rice"), food("old", true)],
    templates: [{ id: "t", name: "Ngày tập", items }],
  });
  expect(sources).toEqual([
    {
      key: "yesterday",
      kind: "yesterday",
      label: "Ngày trước (Thứ 3)",
      items: [{ foodId: "rice", quantity: 3 }],
    },
    { key: "last-week", kind: "last-week", label: "Thứ 4 tuần trước", items: [] },
    { key: "t", kind: "template", label: "Ngày tập", items: [{ foodId: "rice", quantity: 2 }] },
  ]);
});

it("does not offer a day that is unknown", () => {
  expect(fillSources({ day: DAY, days: {}, foods: [], templates: [] })).toEqual([]);
});

it("plans what the day does not have yet", () => {
  const items = [
    { foodId: "rice", quantity: 2 },
    { foodId: "egg", quantity: 1 },
    { foodId: "egg", quantity: 0.5 },
  ];
  expect(planItems({ ...eat("rice", 9) }, items)).toEqual({
    egg: [{ quantity: 1.5, expression: null, eatenAt: null }],
  });
  // A food that was removed from the day has no portions left.
  expect(Object.keys(planItems({ rice: [] }, items))).toEqual(["rice", "egg"]);
});
