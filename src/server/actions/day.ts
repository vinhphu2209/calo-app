"use server";

import { z } from "zod";

import {
  type ActionResult,
  type AddPlannedInput,
  AddPlannedSchema,
  type PlannedItem,
  type SaveFoodDayInput,
  SaveFoodDaySchema,
  type SaveTemplateInput,
  SaveTemplateSchema,
} from "@/lib/domain";

import { fail, toErrorCode, toResult } from "../errors";
import { runAction } from "../run";
import { getSession } from "../session";

import "server-only";

const toItems = (items: readonly PlannedItem[]) =>
  items.map(({ foodId, quantity }) => ({ food_id: foodId, quantity }));

/**
 * Replaces all portions of one food on one day; no portions means that it is removed.
 * `userId` is who made the change: somebody else may have signed in before it was sent (ADR-0005).
 */
export async function saveFoodDay(input: SaveFoodDayInput, userId: string): Promise<ActionResult> {
  if ((await getSession())?.userId !== userId) return fail("unauthenticated");
  return runAction(SaveFoodDaySchema, input, async (supabase, { day, foodId, portions }) => {
    const { error } = await supabase.rpc("fn_save_food_day", {
      p_day: day,
      p_food_id: foodId,
      p_portions: portions.map(({ quantity, expression, eatenAt }) => ({
        quantity,
        expression,
        eaten_at: eatenAt,
      })),
    });
    return toResult(error);
  });
}

/** Adds planned foods, skipping those that the day already has. Returns how many were added. */
export async function addPlanned(input: AddPlannedInput): Promise<ActionResult<number>> {
  return runAction(AddPlannedSchema, input, async (supabase, { day, items }) => {
    const { data, error } = await supabase.rpc("fn_add_planned", {
      p_day: day,
      p_items: toItems(items),
    });
    return error ? fail(toErrorCode(error)) : { ok: true, data };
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
