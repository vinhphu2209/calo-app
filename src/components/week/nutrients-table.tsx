import { Fragment, type ReactElement } from "react";

import { totalText } from "@/components/shared/total-text";
import {
  ANIMAL_PROTEIN_RANGE,
  type DayKey,
  formatAmount,
  formatNumber,
  NUTRIENT_KEYS,
  type NutrientGroup,
  NUTRIENTS,
  type RangeStatus,
  statusOf,
  type WeekSummary,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

import { WeekTableHead } from "./week-table-head";

export type NutrientsTableProps = {
  summary: WeekSummary;
  today: DayKey;
};

const GROUPS: Record<NutrientGroup, string> = {
  macro: "Năng lượng và đa lượng",
  mineral: "Vi chất",
  amino: "Axit amin thiết yếu",
};

const GROUP_KEYS: readonly NutrientGroup[] = ["macro", "mineral", "amino"];

const STATUS_CELL: Record<RangeStatus, { label: string; className: string }> = {
  low: {
    label: "Thiếu",
    className: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  ok: {
    label: "Đạt",
    className: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  high: {
    label: "Vượt",
    className: "bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300",
  },
};

export function NutrientsTable({ summary, today }: NutrientsTableProps): ReactElement {
  const { days, averages } = summary;
  const hasTargets = days.some((entry) => entry.targets !== null);
  const hasMissingCost = days.some(
    (entry) => entry.hasFood && entry.totals.cost.missing.length > 0,
  );
  const hasProteinGap = days.some(
    (entry) => entry.hasFood && entry.totals.nutrients.protein.missing.length > 0,
  );
  const columnCount = days.length + 2;

  return (
    <div className="relative w-full overflow-x-auto rounded-2xl border bg-card">
      <table className="w-max min-w-full border-separate border-spacing-0">
        <WeekTableHead
          firstLabel="Chỉ số"
          lastLabel="TB"
          lastTitle="Trung bình"
          days={days.map((entry) => entry.day)}
          today={today}
        />
        <tbody>
          {GROUP_KEYS.map((group) => (
            <Fragment key={group}>
              <tr className="bg-muted">
                <th
                  colSpan={columnCount}
                  scope="colgroup"
                  className="border-b px-2.5 py-1.5 text-left text-xs font-medium text-muted-foreground"
                >
                  <span className="sticky left-2.5 inline-block">{GROUPS[group]}</span>
                </th>
              </tr>
              {NUTRIENT_KEYS.filter((key) => NUTRIENTS[key].group === group).map((key) => {
                const avg = averages.nutrients[key];
                const hasMissingAvg = days.some(
                  (entry) => entry.hasFood && entry.totals.nutrients[key].missing.length > 0,
                );
                const avgValue = avg === null ? null : totalText(avg, hasMissingAvg, formatAmount);
                return (
                  <tr key={key}>
                    <RowLabel label={NUTRIENTS[key].label} unit={NUTRIENTS[key].unit} />
                    {days.map((entry) => {
                      if (!entry.hasFood) {
                        return <ValueCell key={entry.day} value={null} status={null} />;
                      }
                      const { total, missing } = entry.totals.nutrients[key];
                      return (
                        <ValueCell
                          key={entry.day}
                          value={totalText(total, missing.length > 0, formatAmount)}
                          status={statusOf(total, entry.targets?.ranges[key], missing.length > 0)}
                        />
                      );
                    })}
                    <ValueCell
                      value={avgValue}
                      status={
                        avg === null ? null : statusOf(avg, averages.ranges[key], hasMissingAvg)
                      }
                      isAverage
                    />
                  </tr>
                );
              })}
              {group === "macro" ? (
                <tr>
                  <RowLabel label="Đạm động vật" unit="%" />
                  {days.map((entry) => {
                    const pct = entry.hasFood ? entry.totals.animalProteinPct : null;
                    const isEstimate = entry.totals.nutrients.protein.missing.length > 0;
                    return (
                      <ValueCell
                        key={entry.day}
                        value={pct === null ? null : shareText(pct, isEstimate)}
                        status={
                          pct === null || isEstimate
                            ? null
                            : statusOf(pct, entry.targets ? ANIMAL_PROTEIN_RANGE : undefined)
                        }
                      />
                    );
                  })}
                  <ValueCell
                    value={
                      averages.animalProteinPct === null
                        ? null
                        : shareText(averages.animalProteinPct, hasProteinGap)
                    }
                    status={
                      averages.animalProteinPct === null || hasProteinGap
                        ? null
                        : statusOf(
                            averages.animalProteinPct,
                            hasTargets ? ANIMAL_PROTEIN_RANGE : undefined,
                          )
                    }
                    isAverage
                  />
                </tr>
              ) : null}
            </Fragment>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <RowLabel label="Chi phí" unit="đ" isLast />
            {days.map((entry) => {
              if (!entry.hasFood) {
                return <ValueCell key={entry.day} value={null} status={null} isLast />;
              }
              const { total, missing } = entry.totals.cost;
              return (
                <ValueCell
                  key={entry.day}
                  value={totalText(total, missing.length > 0, formatNumber)}
                  status={null}
                  isLast
                />
              );
            })}
            <ValueCell
              value={
                averages.cost === null
                  ? null
                  : totalText(averages.cost, hasMissingCost, formatNumber)
              }
              status={null}
              isAverage
              isLast
            />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** A share of a partly known amount can be off in both directions. */
const shareText = (pct: number, isEstimate: boolean): string =>
  `${isEstimate ? "≈ " : ""}${formatAmount(pct)}`;

type RowLabelProps = {
  label: string;
  unit: string;
  isLast?: boolean;
};

function RowLabel({ label, unit, isLast = false }: RowLabelProps): ReactElement {
  return (
    <th
      scope="row"
      className={cn(
        "sticky left-0 z-10 border-r bg-card px-2.5 py-2 text-left font-normal",
        !isLast && "border-b",
      )}
    >
      <span className="block text-xs leading-tight font-medium">{label}</span>
      <span className="block text-[11px] leading-tight text-muted-foreground">{unit}</span>
    </th>
  );
}

type ValueCellProps = {
  value: string | null;
  status: RangeStatus | null;
  isAverage?: boolean;
  isLast?: boolean;
};

function ValueCell({
  value,
  status,
  isAverage = false,
  isLast = false,
}: ValueCellProps): ReactElement {
  const tone = status ? STATUS_CELL[status] : null;
  return (
    <td
      className={cn(
        "px-1.5 py-2 text-right text-xs whitespace-nowrap tabular-nums",
        !isLast && "border-b",
        isAverage && "border-l font-semibold",
        tone ? tone.className : isAverage && "bg-muted/40",
      )}
    >
      {value === null ? (
        <span className="text-muted-foreground">–</span>
      ) : (
        <>
          {value === "?" ? (
            <span className="text-muted-foreground">
              <span aria-hidden>?</span>
              <span className="sr-only">Chưa rõ</span>
            </span>
          ) : (
            value
          )}
          {tone ? <span className="sr-only"> {tone.label}</span> : null}
        </>
      )}
    </td>
  );
}
