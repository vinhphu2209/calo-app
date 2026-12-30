import type { ReactElement } from "react";

import { Meter } from "@/components/shared/meter";
import { totalText } from "@/components/shared/total-text";
import {
  ANIMAL_PROTEIN_RANGE,
  type DayTotals,
  formatAmount,
  formatNumber,
  NUTRIENT_KEYS,
  type NutrientGroup,
  NUTRIENTS,
  type Range,
  type RangeStatus,
  statusOf,
  type Targets,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

export type NutrientListProps = { totals: DayTotals; targets: Targets | null };

const GROUPS: Record<NutrientGroup, string> = {
  macro: "Năng lượng và đa lượng",
  mineral: "Vi chất",
  amino: "Axit amin thiết yếu",
};

const STATUS_TEXT: Record<RangeStatus, { text: string; className: string }> = {
  low: { text: "Thiếu", className: "text-amber-700 dark:text-amber-400" },
  ok: { text: "Đạt", className: "text-emerald-700 dark:text-emerald-400" },
  high: { text: "Vượt", className: "text-red-700 dark:text-red-400" },
};

export function rangeText({ min, max }: Range): string {
  if (min !== null && max !== null) return `${formatAmount(min)}–${formatAmount(max)}`;
  if (min !== null) return `từ ${formatAmount(min)}`;
  return max === null ? "" : `tối đa ${formatAmount(max)}`;
}

/** Every nutrient of a day with its target and the foods that lack data. */
export function NutrientList({ totals, targets }: NutrientListProps): ReactElement {
  return (
    <div className="flex flex-col gap-6">
      {(Object.keys(GROUPS) as NutrientGroup[]).map((group) => (
        <section key={group} aria-label={GROUPS[group]}>
          <h3 className="mb-1 text-sm font-medium text-muted-foreground">{GROUPS[group]}</h3>
          <ul className="divide-y">
            {NUTRIENT_KEYS.filter((key) => NUTRIENTS[key].group === group).map((key) => {
              const { total, eaten, missing } = totals.nutrients[key];
              return (
                <NutrientRow
                  key={key}
                  label={NUTRIENTS[key].label}
                  unit={NUTRIENTS[key].unit}
                  total={total}
                  eaten={eaten}
                  missing={missing}
                  range={targets?.ranges[key]}
                />
              );
            })}
            {group === "macro" && totals.animalProteinPct !== null ? (
              <NutrientRow
                label="Đạm động vật"
                unit="%"
                total={totals.animalProteinPct}
                missing={[]}
                // A share of a partly known amount can be off in both directions.
                isEstimate={totals.nutrients.protein.missing.length > 0}
                range={targets ? ANIMAL_PROTEIN_RANGE : undefined}
              />
            ) : null}
          </ul>
        </section>
      ))}
    </div>
  );
}

type NutrientRowProps = {
  label: string;
  unit: string;
  total: number;
  eaten?: number;
  missing: readonly string[];
  isEstimate?: boolean;
  range: Range | undefined;
};

function NutrientRow({
  label,
  unit,
  total,
  eaten,
  missing,
  isEstimate = false,
  range,
}: NutrientRowProps): ReactElement {
  const isPartial = missing.length > 0;
  const status = isEstimate ? null : statusOf(total, range, isPartial);
  // Planned food can still be changed, as on the summary card.
  const isExpected =
    status === "high" && eaten !== undefined && formatAmount(eaten) !== formatAmount(total);
  return (
    <li className="py-2.5">
      <div className="flex items-baseline gap-2">
        <span>{label}</span>
        {status ? (
          <span className={cn("text-xs font-medium", STATUS_TEXT[status].className)}>
            {isExpected ? "Dự kiến vượt" : STATUS_TEXT[status].text}
          </span>
        ) : null}
        <span className="ml-auto tabular-nums">
          <span className="font-medium">
            {isEstimate ? "≈ " : ""}
            {totalText(total, isPartial, formatAmount)}
          </span>
          <span className="text-muted-foreground">
            {range ? ` / ${rangeText(range)}` : ""} {unit}
          </span>
        </span>
      </div>
      {range ? (
        <Meter
          className="mt-1.5"
          label={label}
          target={range.max ?? range.min ?? 0}
          total={total}
          eaten={eaten}
          status={status}
        />
      ) : null}
      {missing.length > 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Chưa có số liệu: {missing.slice(0, 3).join(", ")}
          {missing.length > 3 ? ` và ${formatNumber(missing.length - 3)} món khác` : ""}
        </p>
      ) : null}
    </li>
  );
}
