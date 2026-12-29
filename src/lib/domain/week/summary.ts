import { type DayPortion, portionsOfDay, toCounted, toLines } from "../day";
import { type Food, FOOD_CATEGORY_KEYS } from "../foods";
import {
  type DatedGoal,
  type Profile,
  type Range,
  type Targets,
  targetsOn,
  type Weight,
} from "../goals";
import {
  type DayTotals,
  NUTRIENT_KEYS,
  type NutrientKey,
  roundQuantity,
  sumDay,
} from "../nutrition";
import type { DayKey } from "../time";

export type WeekBody = {
  profile: Profile | null;
  goals: readonly DatedGoal[];
  weights: readonly Weight[];
};

export type SummarizeWeekInput = {
  week: readonly DayKey[];
  portions: readonly DayPortion[];
  foods: readonly Food[];
  body: WeekBody;
};

export type WeekDaySummary = {
  day: DayKey;
  hasFood: boolean;
  totals: DayTotals;
  targets: Targets | null;
};

export type WeekAverages = {
  /** Days in the week that have at least one food. */
  daysWithFood: number;
  /** Mean per nutrient across days with food, or null when the week is empty. */
  nutrients: Record<NutrientKey, number | null>;
  /** Mean animal protein share across days with protein, or null when none do. */
  animalProteinPct: number | null;
  /** Mean daily cost in VND across days with food, or null when the week is empty. */
  cost: number | null;
  /** Target ranges averaged over days with food, for colouring the average column. */
  ranges: Partial<Record<NutrientKey, Range>>;
};

export type WeekFoodRow = {
  food: Food;
  /** Quantity per day in the order of `days`; null on days without this food. */
  quantities: (number | null)[];
  daysUsed: number;
  totalQuantity: number;
};

export type WeekSummary = {
  days: WeekDaySummary[];
  averages: WeekAverages;
  foods: WeekFoodRow[];
};

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function averageRanges(days: readonly WeekDaySummary[]): Partial<Record<NutrientKey, Range>> {
  const result: Partial<Record<NutrientKey, Range>> = {};
  if (days.length === 0) return result;

  for (const key of NUTRIENT_KEYS) {
    const ranges = days
      .map((entry) => entry.targets?.ranges[key])
      .filter((range): range is Range => range !== undefined);
    if (ranges.length !== days.length) continue;

    const mins = ranges
      .map((range) => range.min)
      .filter((value): value is number => value !== null);
    const maxs = ranges
      .map((range) => range.max)
      .filter((value): value is number => value !== null);
    const min = mins.length === ranges.length ? mean(mins) : null;
    const max = maxs.length === ranges.length ? mean(maxs) : null;
    if (min !== null || max !== null) result[key] = { min, max };
  }
  return result;
}

/** Totals, targets, averages over logged days, and food quantities for a week. */
export function summarizeWeek({ week, portions, foods, body }: SummarizeWeekInput): WeekSummary {
  const quantitiesByFood = new Map<string, { food: Food; quantities: (number | null)[] }>();

  const days: WeekDaySummary[] = week.map((day, dayIndex) => {
    const lines = toLines(portionsOfDay(portions, day), foods);
    for (const { food, sums } of lines) {
      if (sums.total <= 0) continue;
      let entry = quantitiesByFood.get(food.id);
      if (!entry) {
        entry = { food, quantities: week.map((): number | null => null) };
        quantitiesByFood.set(food.id, entry);
      }
      entry.quantities[dayIndex] = sums.total;
    }
    return {
      day,
      hasFood: lines.some((line) => line.sums.total > 0),
      totals: sumDay(toCounted(lines)),
      targets: targetsOn(day, body),
    };
  });

  const loggedDays = days.filter((entry) => entry.hasFood);
  const nutrients = Object.fromEntries(
    NUTRIENT_KEYS.map((key) => [
      key,
      mean(loggedDays.map((entry) => entry.totals.nutrients[key].total)),
    ]),
  ) as Record<NutrientKey, number | null>;

  const animalValues = loggedDays
    .map((entry) => entry.totals.animalProteinPct)
    .filter((value): value is number => value !== null);
  const costMean = mean(loggedDays.map((entry) => entry.totals.cost.total));

  const foodRows: WeekFoodRow[] = [...quantitiesByFood.values()]
    .map(({ food, quantities }) => {
      const used = quantities.filter((value): value is number => value !== null);
      return {
        food,
        quantities,
        daysUsed: used.length,
        totalQuantity: roundQuantity(used.reduce((sum, value) => sum + value, 0)),
      };
    })
    .toSorted(
      (a, b) =>
        b.daysUsed - a.daysUsed ||
        FOOD_CATEGORY_KEYS.indexOf(a.food.category) - FOOD_CATEGORY_KEYS.indexOf(b.food.category) ||
        a.food.name.localeCompare(b.food.name, "vi"),
    );

  return {
    days,
    averages: {
      daysWithFood: loggedDays.length,
      nutrients,
      animalProteinPct: mean(animalValues),
      cost: costMean === null ? null : Math.round(costMean),
      ranges: averageRanges(loggedDays),
    },
    foods: foodRows,
  };
}
