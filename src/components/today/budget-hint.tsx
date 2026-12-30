import type { ReactElement } from "react";

import { type Budget, type BudgetPart, formatNumber, formatQuantity } from "@/lib/domain";

export type BudgetHintProps = {
  budget: Budget;
  unit: string;
  /** Without it, no quantities are offered. */
  onFill?: ((quantity: number) => void) | undefined;
};

const PARTS = [
  { key: "kcal", unit: "kcal", fill: "Vừa đủ calo" },
  { key: "protein", unit: "g đạm", fill: "Vừa đủ đạm" },
] as const;

function leftText({ left, isPartial }: BudgetPart, unit: string): string {
  if (left === null) return `chưa rõ ${unit}`;
  const sign = isPartial ? (left >= 0 ? "≤ " : "≥ ") : "";
  return `${left >= 0 ? "còn" : "vượt"} ${sign}${formatNumber(Math.abs(left))} ${unit}`;
}

/** What is left of the day after this food, and quantities that just reach the goal. */
export function BudgetHint({ budget, unit, onFill }: BudgetHintProps): ReactElement {
  const fills = PARTS.filter(({ key }) => budget[key].fill !== null);
  return (
    <div className="flex flex-col gap-2 text-sm tabular-nums">
      <p className="text-muted-foreground">
        Sau món này {PARTS.map(({ key, unit: of }) => leftText(budget[key], of)).join(", ")}
      </p>
      {onFill && fills.length > 0 ? (
        <div className="flex gap-2">
          {fills.map(({ key, fill }) => (
            <button
              key={key}
              type="button"
              onClick={() => onFill(budget[key].fill ?? 0)}
              className="min-h-11 flex-1 rounded-xl border px-2 text-sm active:bg-muted"
            >
              {fill}:{" "}
              <span className="font-medium">
                {formatQuantity(budget[key].fill ?? 0)} {unit}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
