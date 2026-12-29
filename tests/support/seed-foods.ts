import type { FoodFields } from "@/lib/domain";

/** Fictional foods with round numbers, so that totals are easy to check. */
export const FOODS: FoodFields[] = [
  {
    name: "Ức gà",
    category: "protein",
    unit: "lạng",
    nutrients: { kcal: 160, protein: 30, carbs: 0, fat: 4 },
    isAnimal: true,
    price: 10_000,
    dailyMax: 3,
  },
  {
    name: "Cơm trắng",
    category: "carbs",
    unit: "lạng",
    nutrients: { kcal: 130, protein: 3, carbs: 28, fat: 0 },
    isAnimal: false,
    price: null,
    dailyMax: null,
  },
  {
    name: "Viên canxi",
    category: "supplement",
    unit: "viên",
    nutrients: { kcal: 0, protein: 0, carbs: 0, fat: 0, calcium: 200 },
    isAnimal: false,
    price: 1_000,
    dailyMax: null,
  },
];
