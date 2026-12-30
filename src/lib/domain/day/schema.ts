import { z } from "zod";

import { DayKeySchema } from "../time";

export const MAX_QUANTITY = 10_000;
export const QuantitySchema = z.number().positive().max(MAX_QUANTITY);

export const PortionSchema = z.object({
  quantity: QuantitySchema,
  expression: z.string().max(60).nullable(),
  eatenAt: z.iso.datetime({ offset: true }).nullable(),
});

export const SaveFoodDaySchema = z.object({
  day: DayKeySchema,
  foodId: z.uuid(),
  portions: z.array(PortionSchema).max(50),
});
export type SaveFoodDayInput = z.input<typeof SaveFoodDaySchema>;

export const PlannedItemSchema = z.object({ foodId: z.uuid(), quantity: QuantitySchema });
export type PlannedItem = z.infer<typeof PlannedItemSchema>;

export const AddPlannedSchema = z.object({
  day: DayKeySchema,
  items: z.array(PlannedItemSchema).min(1).max(200),
});
export type AddPlannedInput = z.input<typeof AddPlannedSchema>;

export const SaveTemplateSchema = z.object({
  name: z.string().trim().min(1).max(40),
  items: z.array(PlannedItemSchema).min(1).max(200),
});
export type SaveTemplateInput = z.input<typeof SaveTemplateSchema>;

export const UpdateTemplateSchema = SaveTemplateSchema.extend({ id: z.uuid() });
export type UpdateTemplateInput = z.input<typeof UpdateTemplateSchema>;

export type Template = { id: string; name: string; items: PlannedItem[] };

/** Something to fill in a day from: an earlier day or a template. */
export type FillSource = {
  key: string;
  kind: "yesterday" | "last-week" | "template";
  label: string;
  items: PlannedItem[];
};

/** A portion with the day and the food it belongs to. */
export const DayPortionSchema = PortionSchema.extend({ day: DayKeySchema, foodId: z.uuid() });
export type DayPortion = z.output<typeof DayPortionSchema>;
