import { type Food, FOOD_CATEGORY_KEYS } from "../foods";
import type { CountedFood } from "../nutrition";
import type { DayKey } from "../time";
import { type Portion, type PortionSums, sumPortions } from "./portions";
import type { DayPortion, PlannedItem } from "./schema";

/** One food on one day, as the screen shows it. */
export type DayLine = { food: Food; portions: Portion[]; sums: PortionSums };

/** Portions of a day by food id. */
export type FoodPortions = Readonly<Record<string, readonly Portion[]>>;

export function portionsOfDay(all: readonly DayPortion[], day: DayKey): FoodPortions {
  const result: Record<string, Portion[]> = {};
  for (const { day: other, foodId, quantity, expression, eatenAt } of all) {
    if (other === day) (result[foodId] ??= []).push({ quantity, expression, eatenAt });
  }
  return result;
}

/** One line per food, in the order of the categories and then by name. */
export function toLines(portions: FoodPortions, foods: readonly Food[]): DayLine[] {
  return foods
    .flatMap((food) => {
      const own = portions[food.id];
      return own?.length ? [{ food, portions: [...own], sums: sumPortions(own) }] : [];
    })
    .toSorted(
      (a, b) =>
        FOOD_CATEGORY_KEYS.indexOf(a.food.category) - FOOD_CATEGORY_KEYS.indexOf(b.food.category) ||
        a.food.name.localeCompare(b.food.name, "vi"),
    );
}

export function toCounted(lines: readonly DayLine[]): CountedFood[] {
  return lines.map(({ food, sums }) => ({
    name: food.name,
    nutrients: food.nutrients,
    isAnimal: food.isAnimal,
    price: food.price,
    quantity: sums.total,
    eaten: sums.eaten,
  }));
}

/** Foods of a template, to add up like a day on which nothing is eaten yet. */
export function countItems(items: readonly PlannedItem[], foods: readonly Food[]): CountedFood[] {
  return toCounted(
    items.flatMap(({ foodId, quantity }) => {
      const food = foods.find(({ id }) => id === foodId);
      return food
        ? [{ food, portions: [], sums: { total: quantity, eaten: 0, left: quantity } }]
        : [];
    }),
  );
}

/** What to copy to another day. Hidden foods are left out. */
export function toPlannedItems(lines: readonly DayLine[]): PlannedItem[] {
  return lines
    .filter(({ food }) => !food.isArchived)
    .map(({ food, sums }) => ({ foodId: food.id, quantity: sums.total }));
}

export type FoodUsage = { days: number; lastQuantity: number };

/** On how many days each food was used, and how much of it the last time. Oldest portions first. */
export function countUsage(all: readonly DayPortion[]): Record<string, FoodUsage> {
  const perDay = new Map<string, { foodId: string; quantity: number }>();
  for (const { day, foodId, quantity } of all) {
    const key = `${day} ${foodId}`;
    perDay.set(key, { foodId, quantity: (perDay.get(key)?.quantity ?? 0) + quantity });
  }
  const usage: Record<string, FoodUsage> = {};
  for (const { foodId, quantity } of perDay.values()) {
    usage[foodId] = { days: (usage[foodId]?.days ?? 0) + 1, lastQuantity: quantity };
  }
  return usage;
}
