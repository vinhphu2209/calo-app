import { z } from "zod";

import { NUTRIENT_KEYS } from "../nutrition";
import { DayKeySchema } from "../time";

export const GOAL_MODES = ["cut", "maintain", "bulk"] as const;
export type GoalMode = (typeof GOAL_MODES)[number];

export const GoalSchema = z.object({
  mode: z.enum(GOAL_MODES),
  /** How far below or above TDEE, in percent. Not used when maintaining. */
  adjustPct: z.number().min(0).max(50),
  activityFactor: z.number().min(1).max(2.5),
  proteinPerKg: z.number().min(0.5).max(4),
  /** Share of calories from fat, in percent. */
  fatPct: z.number().min(10).max(60),
});
export type Goal = z.infer<typeof GoalSchema>;

/** Values of the sheet. */
export const DEFAULT_GOAL: Goal = {
  mode: "cut",
  adjustPct: 10,
  activityFactor: 1.3,
  proteinPerKg: 2,
  fatPct: 25,
};

export const RangeSchema = z
  .object({ min: z.number().min(0).nullable(), max: z.number().min(0).nullable() })
  .refine(({ min, max }) => min === null || max === null || min <= max);
export type Range = z.infer<typeof RangeSchema>;

export const ProfileSchema = z.object({
  sex: z.enum(["male", "female"]),
  birthYear: z.number().int().min(1900).max(2100),
  heightCm: z.number().min(80).max(260),
  /** Ranges that replace the default ones. */
  targets: z.partialRecord(z.enum(NUTRIENT_KEYS), RangeSchema),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const WeightSchema = z.object({ day: DayKeySchema, kg: z.number().min(20).max(400) });
export type Weight = z.output<typeof WeightSchema>;

export const DatedGoalSchema = GoalSchema.extend({ effectiveFrom: DayKeySchema });
export type DatedGoal = z.output<typeof DatedGoalSchema>;
