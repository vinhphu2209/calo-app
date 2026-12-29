"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { z } from "zod";

import {
  type ActionResult,
  type Backup,
  BackupSchema,
  chunkByDay,
  type DayKey,
  toBackup,
} from "@/lib/domain";

import { toResult } from "../errors";
import { toFoodRow } from "../food-row";
import { getBody } from "../queries/body";
import { getPortions, getTemplates } from "../queries/days";
import { getFoods } from "../queries/foods";
import { runAction } from "../run";
import type { SessionClient } from "../session";

import "server-only";

const ROWS_PER_CALL = 1000;
const EVER = { from: "1900-01-01" as DayKey, to: "2999-12-31" as DayKey };

export async function exportBackup(): Promise<ActionResult<Backup>> {
  return runAction(z.null(), null, async (supabase) => {
    const [foods, portions, templates, body] = await Promise.all([
      getFoods(supabase),
      getPortions(supabase, EVER.from, EVER.to),
      getTemplates(supabase),
      getBody(supabase),
    ]);
    return { ok: true, data: toBackup({ foods, portions, templates, ...body }) };
  });
}

/**
 * Adds a file to the account. Foods and templates with the same name, and days that the file has,
 * are replaced; everything else stays. Running it again gives the same result, which also is the
 * way to go on after an error halfway.
 */
export async function importBackup(input: z.input<typeof BackupSchema>): Promise<ActionResult> {
  return runAction(BackupSchema, input, async (supabase, backup) => {
    for (const step of [importFoods, importDiary, importBody]) {
      const error = await step(supabase, backup);
      if (error) return toResult(error);
    }
    return { ok: true, data: null };
  });
}

type Step = (supabase: SessionClient, backup: Backup) => Promise<PostgrestError | null>;

const importFoods: Step = async (supabase, { foods }) => {
  const archivedAt = new Date().toISOString();
  for (const chunk of chunksOf(foods)) {
    const { error } = await supabase.from("foods").upsert(
      chunk.map((food) => ({
        ...toFoodRow(food),
        source: "import",
        archived_at: food.isArchived ? archivedAt : null,
      })),
      { onConflict: "user_id,name" },
    );
    if (error) return error;
  }
  return null;
};

const importDiary: Step = async (supabase, { portions, templates }) => {
  const ids = new Map((await getFoods(supabase)).map((food) => [food.name, food.id]));
  for (const chunk of chunkByDay(portions, ROWS_PER_CALL)) {
    const { error } = await supabase.rpc("fn_import_portions", {
      p_portions: chunk.map(({ day, food, quantity, expression, eatenAt }) => ({
        day,
        food_id: ids.get(food) ?? null,
        quantity,
        expression,
        eaten_at: eatenAt,
      })),
    });
    if (error) return error;
  }
  for (const { name, items } of templates) {
    const { error } = await supabase.rpc("fn_save_template", {
      p_name: name,
      p_items: items.map(({ food, quantity }) => ({ food_id: ids.get(food) ?? null, quantity })),
    });
    if (error) return error;
  }
  return null;
};

const importBody: Step = async (supabase, { weights, goals, profile }) => {
  for (const chunk of chunksOf(weights)) {
    const { error } = await supabase.from("weights").upsert(chunk, { onConflict: "user_id,day" });
    if (error) return error;
  }
  if (goals.length > 0) {
    const { error } = await supabase.from("goals").upsert(
      goals.map((goal) => ({
        effective_from: goal.effectiveFrom,
        mode: goal.mode,
        adjust_pct: goal.adjustPct,
        activity_factor: goal.activityFactor,
        protein_per_kg: goal.proteinPerKg,
        fat_pct: goal.fatPct,
      })),
      { onConflict: "user_id,effective_from" },
    );
    if (error) return error;
  }
  if (!profile) return null;
  const { error } = await supabase.from("profiles").upsert(
    {
      sex: profile.sex,
      birth_year: profile.birthYear,
      height_cm: profile.heightCm,
      targets: profile.targets,
    },
    { onConflict: "user_id" },
  );
  return error;
};

function chunksOf<T>(entries: readonly T[]): T[][] {
  return Array.from({ length: Math.ceil(entries.length / ROWS_PER_CALL) }, (_, index) =>
    entries.slice(index * ROWS_PER_CALL, (index + 1) * ROWS_PER_CALL),
  );
}
