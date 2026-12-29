import type { Database } from "@/lib/db.types";
import type { FoodFields } from "@/lib/domain";

type FoodInsert = Database["calo"]["Tables"]["foods"]["Insert"];

export function toFoodRow(fields: FoodFields) {
  return {
    name: fields.name,
    category: fields.category,
    unit: fields.unit,
    nutrients: fields.nutrients,
    is_animal: fields.isAnimal,
    price: fields.price,
    daily_max: fields.dailyMax,
  } satisfies FoodInsert;
}
