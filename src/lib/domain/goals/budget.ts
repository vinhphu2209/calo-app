import { foldText, type Food } from "../foods";
import { type DayTotals, roundQuantity } from "../nutrition";
import type { Targets } from "./targets";

export type BudgetPart = {
  /** What is left of the goal, negative when it is exceeded. Null when the food lacks this value. */
  left: number | null;
  /** Other foods lack data, so there is at most this much left. */
  isPartial: boolean;
  /** The quantity of the food that just reaches the goal; null when there is no sensible one. */
  fill: number | null;
};
export type Budget = Record<"kcal" | "protein", BudgetPart>;

/** What can be measured: 5 g on a scale, or half a piece. */
const stepOf = (unit: string): number => (foldText(unit) === "lang" ? 0.05 : 0.5);

/** More than this of one food in a day is no sensible advice. */
const MOST = 20;

/** What is left of the day when it has `next` of the food instead of the `current` quantity. */
export function budgetOf(
  { nutrients }: DayTotals,
  targets: Targets,
  food: Food,
  { current, next }: { current: number; next: number },
): Budget {
  const partOf = (key: "kcal" | "protein"): BudgetPart => {
    const perUnit = food.nutrients[key];
    const isPartial = nutrients[key].missing.some((name) => name !== food.name);
    if (perUnit === undefined) return { left: null, isPartial, fill: null };

    const room = targets[key] - (nutrients[key].total - perUnit * current);
    const step = stepOf(food.unit);
    // Not above the calories, not below the protein. The tiny part hides noise such as 2.9999999.
    const steps =
      key === "kcal"
        ? Math.floor(room / perUnit / step + 1e-9)
        : Math.ceil(room / perUnit / step - 1e-9);
    const fill = perUnit > 0 ? roundQuantity(steps * step) : 0;
    const isSensible = !isPartial && fill > 0 && fill <= (food.dailyMax ?? MOST);
    return { left: room - perUnit * next, isPartial, fill: isSensible ? fill : null };
  };
  const kcal = partOf("kcal");
  const protein = partOf("protein");
  // Rice reaches the protein goal too, but only far above the calories.
  const isWithinKcal =
    kcal.left !== null &&
    protein.fill !== null &&
    kcal.left + (food.nutrients.kcal ?? 0) * (next - protein.fill) >= 0;
  return { kcal, protein: isWithinKcal ? protein : { ...protein, fill: null } };
}
