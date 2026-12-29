import type { DayPortion, Template } from "../day";
import type { Food } from "../foods";
import type { DatedGoal, Profile, Weight } from "../goals";
import type { Backup } from "./schema";

export type BackupSource = {
  foods: readonly Food[];
  portions: readonly DayPortion[];
  templates: readonly Template[];
  weights: readonly Weight[];
  goals: readonly DatedGoal[];
  profile: Profile | null;
};

/** Replaces the ids of foods by their names, so that the file works in another account. */
export function toBackup(source: BackupSource): Backup {
  const names = new Map(source.foods.map((food) => [food.id, food.name]));
  const nameOf = (id: string): string => {
    const name = names.get(id);
    if (name === undefined) throw new Error("a portion or template without its food");
    return name;
  };
  return {
    app: "calo-app",
    version: 1,
    foods: source.foods.map((food) => ({
      name: food.name,
      category: food.category,
      unit: food.unit,
      nutrients: food.nutrients,
      isAnimal: food.isAnimal,
      price: food.price,
      dailyMax: food.dailyMax,
      isArchived: food.isArchived,
    })),
    portions: source.portions.map(({ foodId, ...portion }) => ({
      ...portion,
      food: nameOf(foodId),
    })),
    templates: source.templates.map(({ name, items }) => ({
      name,
      items: items.map(({ foodId, quantity }) => ({ food: nameOf(foodId), quantity })),
    })),
    weights: [...source.weights],
    goals: [...source.goals],
    profile: source.profile,
  };
}

/** Splits into chunks without ever splitting a day: importing a day replaces it. */
export function chunkByDay<T extends { day: string }>(entries: readonly T[], size: number): T[][] {
  const days = Map.groupBy(entries, (entry) => entry.day);
  const chunks: T[][] = [];
  for (const day of days.values()) {
    const last = chunks.at(-1);
    if (last && last.length + day.length <= size) last.push(...day);
    else chunks.push([...day]);
  }
  return chunks;
}
