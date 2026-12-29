import { type Food, FoodFieldsSchema } from "@/lib/domain";

import { unwrap } from "../errors";
import { readAll } from "../read-all";
import type { SessionClient } from "../session";

import "server-only";

/** All foods by name, hidden ones included: the diary can still use them. */
export async function getFoods(supabase: SessionClient): Promise<Food[]> {
  const rows = await readAll(async (from, to) =>
    unwrap(await supabase.from("foods").select("*").order("name").order("id").range(from, to)),
  );
  return rows.map((row) => ({
    ...FoodFieldsSchema.parse({
      name: row.name,
      category: row.category,
      unit: row.unit,
      nutrients: row.nutrients,
      isAnimal: row.is_animal,
      price: row.price,
      dailyMax: row.daily_max,
    }),
    id: row.id,
    isArchived: row.archived_at !== null,
  }));
}
