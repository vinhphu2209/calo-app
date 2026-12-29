import { z } from "zod";

import { PortionSchema, QuantitySchema } from "../day";
import { FoodFieldsSchema } from "../foods";
import { DatedGoalSchema, ProfileSchema, WeightSchema } from "../goals";
import { DayKeySchema } from "../time";

/** A file with everything the user has. Foods are referred to by name, not by id. */
export const BackupSchema = z
  .object({
    app: z.literal("calo-app"),
    version: z.literal(1),
    foods: z.array(FoodFieldsSchema.extend({ isArchived: z.boolean().default(false) })).max(5000),
    portions: z
      .array(PortionSchema.extend({ day: DayKeySchema, food: z.string() }))
      .max(200_000)
      .default([]),
    templates: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(40),
          items: z.array(z.object({ food: z.string(), quantity: QuantitySchema })).max(200),
        }),
      )
      .max(500)
      .default([]),
    weights: z.array(WeightSchema).max(50_000).default([]),
    goals: z.array(DatedGoalSchema).max(10_000).default([]),
    profile: ProfileSchema.nullable().default(null),
  })
  .refine(({ foods }) => new Set(foods.map((food) => food.name)).size === foods.length, {
    message: "duplicate food",
  })
  .refine(
    ({ foods, portions, templates }) => {
      const names = new Set(foods.map((food) => food.name));
      return (
        portions.every(({ food }) => names.has(food)) &&
        templates.every(({ items }) => items.every(({ food }) => names.has(food)))
      );
    },
    { message: "unknown food" },
  );
export type Backup = z.output<typeof BackupSchema>;
