import { type DayKey, type DayPortion, DayPortionSchema, type Template } from "@/lib/domain";

import { unwrap } from "../errors";
import { readAll } from "../read-all";
import type { SessionClient } from "../session";

import "server-only";

/** Portions of the days from `from` to `to`, both included, oldest first. */
export async function getPortions(
  supabase: SessionClient,
  from: DayKey,
  to: DayKey,
): Promise<DayPortion[]> {
  const rows = await readAll(async (start, end) =>
    unwrap(
      await supabase
        .from("day_portions")
        .select("day, food_id, quantity, expression, eaten_at")
        .gte("day", from)
        .lte("day", to)
        .order("day")
        .order("created_at")
        .order("id")
        .range(start, end),
    ),
  );
  return rows.map((row) =>
    DayPortionSchema.parse({
      day: row.day,
      foodId: row.food_id,
      quantity: row.quantity,
      expression: row.expression,
      eatenAt: row.eaten_at,
    }),
  );
}

export async function getTemplates(supabase: SessionClient): Promise<Template[]> {
  const rows = unwrap(
    await supabase
      .from("templates")
      .select("id, name, template_items(food_id, quantity)")
      .order("name"),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    items: row.template_items.map((item) => ({ foodId: item.food_id, quantity: item.quantity })),
  }));
}
