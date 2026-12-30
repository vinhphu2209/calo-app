"use server";

import { type ActionResult, eatenTimeOn, type SaveMealInput, SaveMealSchema } from "@/lib/domain";

import { fail, toErrorCode, toResult } from "../errors";
import { toFoodRow } from "../food-row";
import { runAction } from "../run";
import type { SessionClient } from "../session";

import "server-only";

/** Creates the foods of a meal that is eaten out and adds one portion of each to the day. */
export async function saveMeal(input: SaveMealInput): Promise<ActionResult> {
  return runAction(SaveMealSchema, input, async (supabase, meal) => {
    const now = new Date();
    const { data: created, error } = await supabase
      .from("foods")
      .insert(
        meal.foods.map((fields) => ({
          ...toFoodRow(fields),
          source: meal.source,
          archived_at: meal.isReusable ? null : now.toISOString(),
        })),
      )
      .select("id");
    if (error) return fail(toErrorCode(error));

    const ids = created.map(({ id }) => id);
    const { error: dayError } = await supabase.from("day_portions").insert(
      ids.map((id) => ({
        day: meal.day,
        food_id: id,
        quantity: 1,
        eaten_at: meal.isEaten ? eatenTimeOn(meal.day, now) : null,
      })),
    );
    // Without the day the foods would be left over, and their names taken when it is tried again.
    if (dayError) await removeFoods(supabase, ids);
    return toResult(dayError);
  });
}

async function removeFoods(supabase: SessionClient, ids: readonly string[]): Promise<void> {
  const { error } = await supabase.from("foods").delete().in("id", ids);
  if (error) console.error("Foods of a meal are left over", toErrorCode(error));
}
