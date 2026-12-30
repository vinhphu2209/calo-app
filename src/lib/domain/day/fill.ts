import type { Food } from "../foods";
import { roundQuantity } from "../nutrition";
import { addDays, type DayKey, weekdayName } from "../time";
import { type FoodPortions, toLines, toPlannedItems } from "./lines";
import type { Portion } from "./portions";
import type { FillSource, PlannedItem, Template } from "./schema";

export type FillInput = {
  day: DayKey;
  /** The days that are known. A day that is missing is unknown, which is not the same as empty. */
  days: Readonly<Record<string, FoodPortions>>;
  foods: readonly Food[];
  templates: readonly Template[];
};

/** What a day can be filled in from. Hidden foods are left out. */
export function fillSources({ day, days, foods, templates }: FillInput): FillSource[] {
  const hidden = new Set(foods.filter((food) => food.isArchived).map((food) => food.id));
  const fromDay = (
    kind: "yesterday" | "last-week",
    source: DayKey,
    label: string,
  ): FillSource[] => {
    const portions = days[source];
    return portions
      ? [{ key: kind, kind, label, items: toPlannedItems(toLines(portions, foods)) }]
      : [];
  };
  const before = addDays(day, -1);
  return [
    ...fromDay("yesterday", before, `Ngày trước (${weekdayName(before)})`),
    ...fromDay("last-week", addDays(day, -7), `${weekdayName(day)} tuần trước`),
    ...templates.map((template) => ({
      key: template.id,
      kind: "template" as const,
      label: template.name,
      items: template.items.filter((item) => !hidden.has(item.foodId)),
    })),
  ];
}

/** The items as planned food, without the foods that the day already has. */
export function planItems(
  portions: FoodPortions,
  items: readonly PlannedItem[],
): Record<string, Portion[]> {
  const quantities = new Map<string, number>();
  for (const { foodId, quantity } of items) {
    if (portions[foodId]?.length) continue;
    quantities.set(foodId, roundQuantity((quantities.get(foodId) ?? 0) + quantity));
  }
  return Object.fromEntries(
    [...quantities].map(([foodId, quantity]) => [
      foodId,
      [{ quantity, expression: null, eatenAt: null }],
    ]),
  );
}
