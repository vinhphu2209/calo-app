"use server";

import { z } from "zod";

import {
  type ActionResult,
  dayKeyOf,
  DayKeySchema,
  GoalSchema,
  ProfileSchema,
  WeightSchema,
} from "@/lib/domain";

import { toResult } from "../errors";
import { runAction } from "../run";

import "server-only";

export async function saveWeight(input: z.input<typeof WeightSchema>): Promise<ActionResult> {
  return runAction(WeightSchema, input, async (supabase, weight) => {
    const { error } = await supabase.from("weights").upsert(weight, { onConflict: "user_id,day" });
    return toResult(error);
  });
}

export async function deleteWeight(day: string): Promise<ActionResult> {
  return runAction(DayKeySchema, day, async (supabase, key) => {
    const { error } = await supabase.from("weights").delete().eq("day", key);
    return toResult(error);
  });
}

const SaveGoalSchema = z.object({
  profile: ProfileSchema,
  goal: GoalSchema,
  /** Today's weight, when it changed. */
  kg: WeightSchema.shape.kg.nullable(),
});
export type SaveGoalInput = z.input<typeof SaveGoalSchema>;

/** The goal applies from today on; earlier days keep theirs. */
export async function saveGoal(input: SaveGoalInput): Promise<ActionResult> {
  return runAction(SaveGoalSchema, input, async (supabase, { profile, goal, kg }) => {
    const today = dayKeyOf(new Date());
    const saved = await supabase.from("profiles").upsert(
      {
        sex: profile.sex,
        birth_year: profile.birthYear,
        height_cm: profile.heightCm,
        targets: profile.targets,
      },
      { onConflict: "user_id" },
    );
    if (saved.error) return toResult(saved.error);
    if (kg !== null) {
      const weight = await supabase
        .from("weights")
        .upsert({ day: today, kg }, { onConflict: "user_id,day" });
      if (weight.error) return toResult(weight.error);
    }
    const { error } = await supabase.from("goals").upsert(
      {
        effective_from: today,
        mode: goal.mode,
        adjust_pct: goal.adjustPct,
        activity_factor: goal.activityFactor,
        protein_per_kg: goal.proteinPerKg,
        fat_pct: goal.fatPct,
      },
      { onConflict: "user_id,effective_from" },
    );
    return toResult(error);
  });
}
