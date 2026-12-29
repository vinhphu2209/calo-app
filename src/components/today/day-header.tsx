import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

import { addDays, type DayKey, shortDate, weekdayName } from "@/lib/domain";

export type DayHeaderProps = { day: DayKey; today: DayKey };

const NEAR: Record<number, string> = { [-1]: "Hôm qua", 0: "Hôm nay", 1: "Ngày mai" };

function titleOf(day: DayKey, today: DayKey): string {
  const near = [-1, 0, 1].find((offset) => addDays(today, offset) === day);
  return near === undefined ? weekdayName(day) : (NEAR[near] ?? "");
}

export function DayHeader({ day, today }: DayHeaderProps): ReactElement {
  const hrefOf = (key: DayKey) => (key === today ? "/" : `/?day=${key}`);
  const arrow = "flex size-11 items-center justify-center rounded-lg active:bg-muted";
  return (
    <header className="flex items-center">
      <Link href={hrefOf(addDays(day, -1))} aria-label="Ngày trước" className={arrow}>
        <ChevronLeft aria-hidden className="size-5" />
      </Link>
      <div className="flex-1 text-center">
        <h1 className="text-lg leading-tight font-semibold">{titleOf(day, today)}</h1>
        <p className="text-xs text-muted-foreground">
          {weekdayName(day)}, {shortDate(day)}
          {day === today ? null : (
            <>
              {" · "}
              <Link href="/" className="font-medium text-primary">
                Về hôm nay
              </Link>
            </>
          )}
        </p>
      </div>
      <Link href={hrefOf(addDays(day, 1))} aria-label="Ngày sau" className={arrow}>
        <ChevronRight aria-hidden className="size-5" />
      </Link>
    </header>
  );
}
