"use server";

import { z } from "zod";

import {
  type ActionResult,
  type PlannedItem,
  type SaveFoodDayInput,
  SaveFoodDaysSchema,
  type SaveTemplateInput,
  SaveTemplateSchema,
} from "@/lib/domain";

import { fail, toResult } from "../errors";
import { runAction } from "../run";
import { getSession } from "../session";

import "server-only";

const toItems = (items: readonly PlannedItem[]) =>
  items.map(({ foodId, quantity }) => ({ food_id: foodId, quantity }));

/**
 * For each change, replaces all portions of one food on one day; no portions means that it is
 * removed. `userId` is who made the changes: somebody else may have signed in before they were sent
 * (ADR-0005). After an error some may be saved; sending them again does no harm.
 */
export async function saveFoodDays(
  changes: readonly SaveFoodDayInput[],
  userId: string,
): Promise<ActionResult> {
  if ((await getSession())?.userId !== userId) return fail("unauthenticated");
  return runAction(SaveFoodDaysSchema, changes, async (supabase, parsed) => {
    const results = await Promise.all(
      parsed.map(({ day, foodId, portions }) =>
        supabase.rpc("fn_save_food_day", {
          p_day: day,
          p_food_id: foodId,
          p_portions: portions.map(({ quantity, expression, eatenAt }) => ({
            quantity,
            expression,
            eaten_at: eatenAt,
          })),
        }),
      ),
    );
    return toResult(results.find(({ error }) => error !== null)?.error ?? null);
  });
}

/** Creates a template, or replaces the one with the same name. */
export async function saveTemplate(input: SaveTemplateInput): Promise<ActionResult> {
  return runAction(SaveTemplateSchema, input, async (supabase, { name, items }) => {
    const { error } = await supabase.rpc("fn_save_template", {
      p_name: name,
      p_items: toItems(items),
    });
    return toResult(error);
  });
}

export async function deleteTemplate(id: string): Promise<ActionResult> {
  return runAction(z.uuid(), id, async (supabase, templateId) => {
    const { error } = await supabase.from("templates").delete().eq("id", templateId);
    return toResult(error);
  });
}
