import { NUTRIENT_KEYS, type NutrientKey, type Nutrients } from "./nutrients";

/** How much of a food counts, and how much of that is eaten already. */
export type CountedFood = {
  name: string;
  nutrients: Nutrients;
  isAnimal: boolean;
  /** VND per unit; null when unknown. */
  price: number | null;
  quantity: number;
  eaten: number;
};

export type NutrientTotal = {
  total: number;
  eaten: number;
  /** Foods without a value for this nutrient: the real total is higher. */
  missing: string[];
};

export type DayTotals = {
  nutrients: Record<NutrientKey, NutrientTotal>;
  /** Share of protein from animal foods, 0–100; null without protein. */
  animalProteinPct: number | null;
  cost: { total: number; missing: string[] };
};

export function sumDay(foods: readonly CountedFood[]): DayTotals {
  const counted = foods.filter((food) => food.quantity > 0);
  const totalOf = (key: NutrientKey): NutrientTotal => {
    const result: NutrientTotal = { total: 0, eaten: 0, missing: [] };
    for (const food of counted) {
      const perUnit = food.nutrients[key];
      if (perUnit === undefined) {
        result.missing.push(food.name);
      } else {
        result.total += perUnit * food.quantity;
        result.eaten += perUnit * food.eaten;
      }
    }
    return result;
  };
  const nutrients = Object.fromEntries(NUTRIENT_KEYS.map((key) => [key, totalOf(key)])) as Record<
    NutrientKey,
    NutrientTotal
  >;

  const animal = counted
    .filter((food) => food.isAnimal)
    .reduce((sum, food) => sum + (food.nutrients.protein ?? 0) * food.quantity, 0);
  const protein = nutrients.protein.total;

  return {
    nutrients,
    animalProteinPct: protein > 0 ? (animal / protein) * 100 : null,
    cost: {
      total: Math.round(counted.reduce((sum, food) => sum + (food.price ?? 0) * food.quantity, 0)),
      missing: counted.filter((food) => food.price === null).map((food) => food.name),
    },
  };
}
