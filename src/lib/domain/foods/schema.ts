import { z } from "zod";

import { NutrientsSchema } from "../nutrition";

export const FOOD_CATEGORIES = {
  protein: "Giàu đạm",
  carbs: "Giàu carbs",
  fat: "Giàu béo",
  vegetable: "Rau củ",
  fruit: "Trái cây",
  supplement: "Bổ sung",
  other: "Khác",
} as const;
export type FoodCategory = keyof typeof FOOD_CATEGORIES;
export const FOOD_CATEGORY_KEYS = Object.keys(FOOD_CATEGORIES) as FoodCategory[];

export const MAX_NAME_LENGTH = 80;

export const FoodFieldsSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  category: z.enum(FOOD_CATEGORY_KEYS),
  /** What a quantity of 1 means, e.g. "lạng" (100 g) or "viên". */
  unit: z.string().trim().min(1).max(20),
  nutrients: NutrientsSchema,
  isAnimal: z.boolean(),
  /** VND per unit. */
  price: z.number().int().min(0).max(100_000_000).nullable(),
  dailyMax: z.number().positive().max(10_000).nullable(),
});
export type FoodFields = z.infer<typeof FoodFieldsSchema>;

export type Food = FoodFields & { id: string; isArchived: boolean };
