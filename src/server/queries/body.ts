import {
  type DatedGoal,
  DatedGoalSchema,
  type Profile,
  ProfileSchema,
  type Weight,
  WeightSchema,
} from "@/lib/domain";

import { unwrap } from "../errors";
import { readAll } from "../read-all";
import type { SessionClient } from "../session";

import "server-only";

export type Body = { profile: Profile | null; goals: DatedGoal[]; weights: Weight[] };

/** Everything that targets depend on, oldest first. */
export async function getBody(supabase: SessionClient): Promise<Body> {
  const [profiles, goals, weights] = await Promise.all([
    supabase.from("profiles").select("sex, birth_year, height_cm, targets").limit(1).then(unwrap),
    supabase.from("goals").select("*").order("effective_from").then(unwrap),
    readAll(async (from, to) =>
      unwrap(await supabase.from("weights").select("day, kg").order("day").range(from, to)),
    ),
  ]);
  const [profile] = profiles;
  return {
    profile: profile
      ? ProfileSchema.parse({
          sex: profile.sex,
          birthYear: profile.birth_year,
          heightCm: profile.height_cm,
          targets: profile.targets,
        })
      : null,
    goals: goals.map((goal) =>
      DatedGoalSchema.parse({
        effectiveFrom: goal.effective_from,
        mode: goal.mode,
        adjustPct: goal.adjust_pct,
        activityFactor: goal.activity_factor,
        proteinPerKg: goal.protein_per_kg,
        fatPct: goal.fat_pct,
      }),
    ),
    weights: weights.map((weight) => WeightSchema.parse(weight)),
  };
}
