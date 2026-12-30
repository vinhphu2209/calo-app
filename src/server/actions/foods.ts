"use server";

import { z } from "zod";

import {
  type ActionResult,
  type FoodFields,
  FoodFieldsSchema,
  NutrientsSchema,
} from "@/lib/domain";

import { fail, toErrorCode, toResult } from "../errors";
import { toFoodRow } from "../food-row";
import { runAction } from "../run";

import "server-only";

const CreateFoodsSchema = z.object({
  foods: z.array(FoodFieldsSchema).min(1).max(200),
  source: z.enum(["manual", "ai"]),
});

/** Saves all of the foods or none of them. */
export async function createFoods(input: z.input<typeof CreateFoodsSchema>): Promise<ActionResult> {
  return runAction(CreateFoodsSchema, input, async (supabase, { foods, source }) => {
    const { error } = await supabase
      .from("foods")
      .insert(foods.map((fields) => ({ ...toFoodRow(fields), source })));
    return toResult(error);
  });
}

const UpdateFoodSchema = z.object({ id: z.uuid(), fields: FoodFieldsSchema });

/** Totals of earlier days follow the change. */
export async function updateFood(input: { id: string; fields: FoodFields }): Promise<ActionResult> {
  return runAction(UpdateFoodSchema, input, async (supabase, { id, fields }) => {
    const { data, error } = await supabase
      .from("foods")
      .update(toFoodRow(fields))
      .eq("id", id)
      .select("id");
    if (error) return fail(toErrorCode(error));
    return data.length === 0 ? fail("not_found") : { ok: true, data: null };
  });
}

const FillNutrientsSchema = z.object({
  items: z
    .array(z.object({ id: z.uuid(), nutrients: NutrientsSchema }))
    .min(1)
    .max(200),
});

/** Adds nutrients that the foods lack. A value that is there is never changed. */
export async function fillNutrients(
  input: z.input<typeof FillNutrientsSchema>,
): Promise<ActionResult> {
  return runAction(FillNutrientsSchema, input, async (supabase, { items }) => {
    const { data: rows, error } = await supabase
      .from("foods")
      .select("id, nutrients, updated_at")
      .in(
        "id",
        items.map(({ id }) => id),
      );
    if (error) return fail(toErrorCode(error));
    const byId = new Map(rows.map((row) => [row.id, row]));
    const results = await Promise.all(
      items.map(async ({ id, nutrients }): Promise<ActionResult> => {
        const row = byId.get(id);
        if (!row) return fail("not_found");
        const { data, error } = await supabase
          .from("foods")
          .update({ nutrients: { ...nutrients, ...NutrientsSchema.parse(row.nutrients) } })
          .eq("id", id)
          // Changed on another device since it was read: that change must stay.
          .eq("updated_at", row.updated_at)
          .select("id");
        if (error) return fail(toErrorCode(error));
        return data.length === 0 ? fail("unexpected") : { ok: true, data: null };
      }),
    );
    // Those that were saved stay: sending the rest again changes nothing about them.
    return results.find((result) => !result.ok) ?? { ok: true, data: null };
  });
}

const ArchiveFoodSchema = z.object({ id: z.uuid(), isArchived: z.boolean() });

/** A hidden food is not offered any more, but stays in the diary. */
export async function setFoodArchived(input: {
  id: string;
  isArchived: boolean;
}): Promise<ActionResult> {
  return runAction(ArchiveFoodSchema, input, async (supabase, { id, isArchived }) => {
    const { error } = await supabase
      .from("foods")
      .update({ archived_at: isArchived ? new Date().toISOString() : null })
      .eq("id", id);
    return toResult(error);
  });
}

/** Only for a food that no day uses. */
export async function deleteFood(id: string): Promise<ActionResult> {
  return runAction(z.uuid(), id, async (supabase, foodId) => {
    const { error } = await supabase.from("foods").delete().eq("id", foodId);
    return toResult(error);
  });
}
