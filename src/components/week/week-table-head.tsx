import Link from "next/link";
import type { ReactElement } from "react";

import { type DayKey, shortDate, weekdayIndex, weekdayName } from "@/lib/domain";
import { cn } from "@/lib/utils";

const SHORT_WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

export type WeekTableHeadProps = {
  firstLabel: string;
  lastLabel: string;
  lastTitle: string;
  days: readonly DayKey[];
  today: DayKey;
};

export function WeekTableHead({
  firstLabel,
  lastLabel,
  lastTitle,
  days,
  today,
}: WeekTableHeadProps): ReactElement {
  return (
    <thead>
      <tr>
        <th
          scope="col"
          className="sticky left-0 z-20 min-w-28 border-r border-b bg-card px-2.5 py-2 text-left text-xs font-medium text-muted-foreground"
        >
          {firstLabel}
        </th>
        {days.map((day) => {
          const isToday = day === today;
          return (
            <th key={day} scope="col" className="min-w-14 border-b p-1 text-center">
              <Link
                href={isToday ? "/" : `/?day=${day}`}
                title={`${weekdayName(day)}, ${shortDate(day)}`}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center rounded-md px-1 active:bg-muted",
                  isToday && "text-primary",
                )}
              >
                <span className="text-xs leading-tight font-semibold">
                  {SHORT_WEEKDAYS[weekdayIndex(day)] ?? ""}
                </span>
                <span
                  className={cn(
                    "text-[11px] leading-tight font-normal tabular-nums",
                    isToday ? "text-primary/80" : "text-muted-foreground",
                  )}
                >
                  {shortDate(day)}
                </span>
              </Link>
            </th>
          );
        })}
        <th
          scope="col"
          title={lastTitle}
          className="min-w-14 border-b border-l bg-muted/40 p-2 text-center text-xs font-semibold"
        >
          {lastLabel}
        </th>
      </tr>
    </thead>
  );
}
