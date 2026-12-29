import { z } from "zod";

export type NutrientGroup = "macro" | "mineral" | "amino";

type NutrientInfo = { label: string; unit: "kcal" | "g" | "mg" | "IU"; group: NutrientGroup };

/** Everything the app counts, in the order in which it is shown. */
export const NUTRIENTS = {
  kcal: { label: "Calo", unit: "kcal", group: "macro" },
  protein: { label: "Đạm", unit: "g", group: "macro" },
  carbs: { label: "Carbs", unit: "g", group: "macro" },
  fat: { label: "Chất béo", unit: "g", group: "macro" },
  fibre: { label: "Chất xơ", unit: "g", group: "macro" },
  omega3: { label: "Omega-3", unit: "mg", group: "mineral" },
  magnesium: { label: "Magie", unit: "mg", group: "mineral" },
  zinc: { label: "Kẽm", unit: "mg", group: "mineral" },
  calcium: { label: "Canxi", unit: "mg", group: "mineral" },
  vitaminD: { label: "Vitamin D3", unit: "IU", group: "mineral" },
  iron: { label: "Sắt", unit: "mg", group: "mineral" },
  potassium: { label: "Kali", unit: "mg", group: "mineral" },
  sodium: { label: "Natri", unit: "mg", group: "mineral" },
  cholesterol: { label: "Cholesterol", unit: "mg", group: "mineral" },
  leucine: { label: "Leucine", unit: "mg", group: "amino" },
  isoleucine: { label: "Isoleucine", unit: "mg", group: "amino" },
  valine: { label: "Valine", unit: "mg", group: "amino" },
  lysine: { label: "Lysine", unit: "mg", group: "amino" },
  histidine: { label: "Histidine", unit: "mg", group: "amino" },
  threonine: { label: "Threonine", unit: "mg", group: "amino" },
  tryptophan: { label: "Tryptophan", unit: "mg", group: "amino" },
  methionine: { label: "Methionine", unit: "mg", group: "amino" },
  phenylalanine: { label: "Phenylalanine", unit: "mg", group: "amino" },
} as const satisfies Record<string, NutrientInfo>;

export type NutrientKey = keyof typeof NUTRIENTS;
export const NUTRIENT_KEYS = Object.keys(NUTRIENTS) as NutrientKey[];

/** Amounts per 1 unit of a food. A missing key means unknown, which is not the same as 0. */
export type Nutrients = Partial<Record<NutrientKey, number>>;

const Amount = z.number().min(0).max(1_000_000);

export const NutrientsSchema: z.ZodType<Nutrients> = z.partialRecord(z.enum(NUTRIENT_KEYS), Amount);
