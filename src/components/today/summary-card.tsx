"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { type ReactElement, useState } from "react";

import { NutrientList } from "@/components/nutrients/nutrient-list";
import { Meter, meterTone } from "@/components/shared/meter";
import { totalText } from "@/components/shared/total-text";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  type DayTotals,
  formatNumber,
  NUTRIENTS,
  plannedOf,
  statusOf,
  type Targets,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

export type SummaryCardProps = { totals: DayTotals; targets: Targets | null };

const MACROS = ["protein", "carbs", "fat"] as const;

export function SummaryCard({ totals, targets }: SummaryCardProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const kcal = totals.nutrients.kcal;
  const isKcalPartial = kcal.missing.length > 0;
  const isCostPartial = totals.cost.missing.length > 0;
  const left = targets ? targets.kcal - kcal.total : null;
  const isPartlyEaten = Math.round(kcal.eaten) !== Math.round(kcal.total);
  const status = targets ? statusOf(kcal.total, targets.ranges.kcal, isKcalPartial) : null;
  const tone = meterTone(status);
  // Planned food can still be changed, so the day is not above the goal yet.
  const overText = isPartlyEaten ? "Dự kiến vượt" : "Vượt";
  return (
    <section aria-label="Tổng trong ngày" className="rounded-2xl border bg-card p-4">
      <div className="flex items-end justify-between gap-3">
        <p className="shrink-0 whitespace-nowrap tabular-nums">
          <span className="text-4xl leading-none font-semibold" data-testid="kcal-total">
            {totalText(kcal.total, isKcalPartial, formatNumber)}
          </span>
          <span className="text-muted-foreground">
            {targets ? ` / ${formatNumber(targets.kcal)}` : ""} kcal
          </span>
        </p>
        {left !== null ? (
          <p
            className={cn(
              "text-right text-sm font-medium tabular-nums",
              left < 0 && status === "high" && "text-red-700 dark:text-red-400",
            )}
          >
            {left >= 0 ? "Còn" : overText}{" "}
            <span className="whitespace-nowrap">
              {isKcalPartial ? (left >= 0 ? "≤ " : "≥ ") : ""}
              {formatNumber(Math.abs(left))}
            </span>
          </p>
        ) : null}
      </div>
      {targets ? (
        <Meter
          className="mt-3 h-2.5"
          label="Calo"
          target={targets.kcal}
          max={targets.ranges.kcal?.max}
          total={kcal.total}
          eaten={kcal.eaten}
          status={status}
          hasTargetLabel
        />
      ) : (
        <Link href="/more/goal" className="mt-3 block text-sm font-medium text-primary">
          Đặt mục tiêu để biết mỗi ngày cần ăn bao nhiêu
        </Link>
      )}
      {isKcalPartial ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Chưa có calo của: {kcal.missing.join(", ")}
        </p>
      ) : null}
      {isPartlyEaten ? (
        <div className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted-foreground tabular-nums">
          <LegendItem color={tone.eaten} text={`Đã ăn ${formatNumber(kcal.eaten)}`} />
          <LegendItem color={tone.planned} text={`Dự định ${formatNumber(plannedOf(kcal))}`} />
        </div>
      ) : null}
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {MACROS.map((key) => {
          const { total, eaten, missing } = totals.nutrients[key];
          return (
            <div key={key}>
              <dt className="text-xs text-muted-foreground">{NUTRIENTS[key].label}</dt>
              <dd className="mb-1.5 tabular-nums">
                <span className="font-semibold">
                  {totalText(total, missing.length > 0, formatNumber)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {targets ? ` / ${formatNumber(targets[key])}` : ""} g
                </span>
              </dd>
              {targets ? (
                <Meter
                  label={NUTRIENTS[key].label}
                  target={targets[key]}
                  max={targets.ranges[key]?.max}
                  total={total}
                  eaten={eaten}
                  status={statusOf(total, targets.ranges[key], missing.length > 0)}
                />
              ) : null}
            </div>
          );
        })}
      </dl>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="mt-2 -mb-2 flex min-h-11 w-full items-center text-sm text-muted-foreground"
      >
        <span className="font-medium text-foreground">Tất cả chỉ số</span>
        {totals.cost.total > 0 ? (
          <span className="ml-auto tabular-nums">
            {totalText(totals.cost.total, isCostPartial, formatNumber)}đ
          </span>
        ) : null}
        <ChevronRight
          aria-hidden
          className={totals.cost.total > 0 ? "ml-1 size-4" : "ml-auto size-4"}
        />
      </button>
      <Drawer open={isOpen} onOpenChange={setIsOpen} showSwipeHandle>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Tất cả chỉ số</DrawerTitle>
            <DrawerDescription>
              Tính cả món đã ăn và dự định. Phần đậm trên thanh là đã ăn, phần nhạt là dự định, phần
              đỏ là vượt mức.
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto overscroll-contain p-4 pb-8">
            <NutrientList totals={totals} targets={targets} />
          </div>
        </DrawerContent>
      </Drawer>
    </section>
  );
}

function LegendItem({ color, text }: { color: string; text: string }): ReactElement {
  return (
    <p>
      <span aria-hidden className={cn("mr-1.5 inline-block size-2 rounded-full", color)} />
      {text}
      <span className="sr-only"> kcal</span>
    </p>
  );
}
