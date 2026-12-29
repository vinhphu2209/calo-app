import type { ReactElement } from "react";

import { type Food, formatAmount, formatNumber, formatQuantity } from "@/lib/domain";

export type FoodFactsProps = { food: Food; quantity: number };

const SHOWN = [
  ["kcal", "kcal"],
  ["protein", "g đạm"],
  ["carbs", "g carbs"],
  ["fat", "g béo"],
] as const;

/** What the quantity adds up to, updated while typing. */
export function FoodFacts({ food, quantity }: FoodFactsProps): ReactElement {
  const isOverMax = food.dailyMax !== null && quantity > food.dailyMax;
  return (
    <div className="text-sm text-muted-foreground tabular-nums">
      <p className="flex justify-between gap-2">
        {SHOWN.map(([key, label]) => {
          const perUnit = food.nutrients[key];
          return (
            <span key={key}>
              <span className="font-semibold text-foreground">
                {perUnit === undefined
                  ? "?"
                  : key === "kcal"
                    ? formatNumber(perUnit * quantity)
                    : formatAmount(perUnit * quantity)}
              </span>{" "}
              {label}
            </span>
          );
        })}
      </p>
      {isOverMax ? (
        <p role="status" className="mt-1 font-medium text-red-700 dark:text-red-400">
          Quá mức {formatQuantity(food.dailyMax ?? 0)} {food.unit} mỗi ngày
        </p>
      ) : null}
    </div>
  );
}
