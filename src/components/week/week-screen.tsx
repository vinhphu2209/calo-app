"use client";

import Link from "next/link";
import { type ReactElement, useState } from "react";

import { useCurrentDay } from "@/hooks/use-current-day";
import type { DayKey, WeekSummary } from "@/lib/domain";
import { cn } from "@/lib/utils";

import { FoodsTable } from "./foods-table";
import { NutrientsTable } from "./nutrients-table";
import { WeekHeader } from "./week-header";

export type WeekScreenProps = {
  summary: WeekSummary;
  monday: DayKey;
  sunday: DayKey;
  today: DayKey;
};

type WeekView = "nutrients" | "foods";

const VIEWS: readonly { key: WeekView; label: string }[] = [
  { key: "nutrients", label: "Chỉ số" },
  { key: "foods", label: "Món ăn" },
];

export function WeekScreen({ summary, monday, sunday, ...props }: WeekScreenProps): ReactElement {
  const today = useCurrentDay(props.today);
  const [view, setView] = useState<WeekView>("nutrients");
  const hasTargets = summary.days.some((entry) => entry.targets !== null);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 px-4 pt-2 pb-6">
      <WeekHeader monday={monday} sunday={sunday} today={today} />

      <div
        role="group"
        aria-label="Chế độ xem"
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        {VIEWS.map(({ key, label }) => {
          const isActive = view === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setView(key)}
              className={cn(
                "min-h-11 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-background font-semibold text-foreground shadow-xs"
                  : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      {view === "nutrients" ? (
        <>
          <p className="px-1 text-xs text-muted-foreground">
            {summary.averages.daysWithFood > 0
              ? `Trung bình tính trên ${summary.averages.daysWithFood} ngày có món.`
              : "Tuần này chưa có món nào."}
            {!hasTargets ? (
              <>
                {" "}
                <Link href="/more/goal" className="font-medium text-primary">
                  Đặt mục tiêu
                </Link>{" "}
                để tô màu theo ngưỡng.
              </>
            ) : null}
          </p>
          <NutrientsTable summary={summary} today={today} />
        </>
      ) : (
        <FoodsTable summary={summary} today={today} />
      )}
    </div>
  );
}
