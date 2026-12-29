import type { NutrientKey } from "../nutrition";
import type { DayKey } from "../time";
import type { DatedGoal, Goal, Profile, Range, Weight } from "./schema";

const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;

/** Ranges that do not depend on the body, from the sheet. */
const FIXED_RANGES: Partial<Record<NutrientKey, Range>> = {
  fibre: { min: 30, max: 40 },
  omega3: { min: 1000, max: 2000 },
  magnesium: { min: 450, max: 500 },
  zinc: { min: 12, max: 40 },
  calcium: { min: 1000, max: 1300 },
  vitaminD: { min: 1000, max: 2000 },
  iron: { min: 10, max: 15 },
  potassium: { min: 3500, max: 4700 },
  sodium: { min: null, max: 2300 },
  cholesterol: { min: null, max: 300 },
};

/** Least amount of essential amino acids per day, in mg per kg of body weight. */
const AMINO_MG_PER_KG: Partial<Record<NutrientKey, number>> = {
  leucine: 39,
  isoleucine: 20,
  valine: 26,
  lysine: 30,
  histidine: 10,
  threonine: 15,
  tryptophan: 4,
  // Together with cysteine and tyrosine, which the app does not count.
  methionine: 15,
  phenylalanine: 25,
};

export const ANIMAL_PROTEIN_RANGE: Range = { min: 60, max: 70 };

export type Targets = {
  bmr: number;
  tdee: number;
  /** Calories to aim for. */
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  ranges: Partial<Record<NutrientKey, Range>>;
};

/** Mifflin-St Jeor. */
export function basalRate(profile: Profile, kg: number, year: number): number {
  const age = year - profile.birthYear;
  return 10 * kg + 6.25 * profile.heightCm - 5 * age + (profile.sex === "male" ? 5 : -161);
}

export function computeTargets(profile: Profile, goal: Goal, kg: number, day: DayKey): Targets {
  const bmr = basalRate(profile, kg, Number(day.slice(0, 4)));
  const tdee = bmr * goal.activityFactor;
  const sign = { cut: -1, maintain: 0, bulk: 1 }[goal.mode];
  const kcal = tdee * (1 + (sign * goal.adjustPct) / 100);
  const protein = goal.proteinPerKg * kg;
  const fat = (kcal * goal.fatPct) / 100 / KCAL_PER_G.fat;
  const carbs = Math.max(
    0,
    (kcal - protein * KCAL_PER_G.protein - fat * KCAL_PER_G.fat) / KCAL_PER_G.carbs,
  );
  const around = (value: number, share: number): Range => ({
    min: value * (1 - share),
    max: value * (1 + share),
  });
  const amino = Object.fromEntries(
    Object.entries(AMINO_MG_PER_KG).map(([key, perKg]) => [key, { min: perKg * kg, max: null }]),
  );
  return {
    bmr,
    tdee,
    kcal,
    protein,
    fat,
    carbs,
    ranges: {
      kcal: around(kcal, 0.05),
      // The sheet aims for 1.6–2.0 g per kg: 80–100% of the chosen factor.
      protein: { min: protein * 0.8, max: protein * 1.2 },
      carbs: around(carbs, 0.15),
      fat: around(fat, 0.2),
      ...FIXED_RANGES,
      ...amino,
      ...profile.targets,
    },
  };
}

/** The latest entry on or before the day, or the first one for days before it. */
export function inForceOn<T>(
  entries: readonly T[],
  day: DayKey,
  dayOf: (entry: T) => DayKey,
): T | null {
  const sorted = entries.toSorted((a, b) => dayOf(a).localeCompare(dayOf(b)));
  return sorted.findLast((entry) => dayOf(entry) <= day) ?? sorted[0] ?? null;
}

/** Targets of a day, or null until there is a profile and a weight. */
export function targetsOn(
  day: DayKey,
  body: {
    profile: Profile | null;
    goals: readonly DatedGoal[];
    weights: readonly Weight[];
  },
): Targets | null {
  const goal = inForceOn(body.goals, day, (entry) => entry.effectiveFrom);
  const weight = inForceOn(body.weights, day, (entry) => entry.day);
  if (!body.profile || !goal || !weight) return null;
  return computeTargets(body.profile, goal, weight.kg, day);
}
