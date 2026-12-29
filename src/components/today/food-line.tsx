import { Check } from "lucide-react";
import type { ReactElement } from "react";

import { type DayLine, formatNumber, formatQuantity } from "@/lib/domain";
import { cn } from "@/lib/utils";

export type FoodLineProps = { line: DayLine; onOpen: () => void; onToggleEaten: () => void };

export function FoodLine({ line, onOpen, onToggleEaten }: FoodLineProps): ReactElement {
  const { food, sums } = line;
  const isEaten = sums.left === 0;
  const isPartial = sums.eaten > 0 && !isEaten;
  const isOverMax = food.dailyMax !== null && sums.total > food.dailyMax;
  const kcal = food.nutrients.kcal;
  const protein = food.nutrients.protein;
  return (
    <li className="flex items-stretch">
      <button
        type="button"
        role="checkbox"
        aria-checked={isPartial ? "mixed" : isEaten}
        aria-label={`Đã ăn ${food.name}`}
        onClick={onToggleEaten}
        className="flex w-12 shrink-0 items-center justify-center"
      >
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full border-2",
            isEaten ? "border-emerald-600 bg-emerald-600 text-white" : "border-input",
            isPartial && "border-emerald-600",
          )}
        >
          {isEaten ? <Check aria-hidden className="size-4" strokeWidth={3} /> : null}
          {isPartial ? <span className="size-2.5 rounded-full bg-emerald-600" /> : null}
        </span>
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pr-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{food.name}</span>
          <span className="block text-sm text-muted-foreground tabular-nums">
            {isPartial ? `${formatQuantity(sums.eaten)} / ` : ""}
            {formatQuantity(sums.total)} {food.unit}
            {isOverMax ? (
              <span className="font-medium text-red-700 dark:text-red-400">
                {" "}
                · quá mức {formatQuantity(food.dailyMax ?? 0)}
              </span>
            ) : null}
          </span>
        </span>
        <span className="text-right tabular-nums">
          <span className="block font-medium">
            {kcal === undefined ? "?" : formatNumber(kcal * sums.total)}
          </span>
          <span className="block text-xs text-muted-foreground">
            {protein === undefined ? "?" : formatNumber(protein * sums.total)} g đạm
          </span>
        </span>
      </button>
    </li>
  );
}
