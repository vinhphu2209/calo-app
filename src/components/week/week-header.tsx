import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

import { addDays, type DayKey, shortDate, weekOf } from "@/lib/domain";

export type WeekHeaderProps = {
  monday: DayKey;
  sunday: DayKey;
  today: DayKey;
};

function labelOf(monday: DayKey, thisWeekMonday: DayKey): string | null {
  if (monday === thisWeekMonday) return "Tuần này";
  if (monday === addDays(thisWeekMonday, -7)) return "Tuần trước";
  if (monday === addDays(thisWeekMonday, 7)) return "Tuần sau";
  return null;
}

export function WeekHeader({ monday, sunday, today }: WeekHeaderProps): ReactElement {
  const thisWeekMonday = weekOf(today)[0] ?? today;
  const isThisWeek = monday === thisWeekMonday;
  const subtitle = labelOf(monday, thisWeekMonday);
  const hrefOf = (key: DayKey) => (key === thisWeekMonday ? "/week" : `/week?day=${key}`);
  const arrow = "flex size-11 items-center justify-center rounded-lg active:bg-muted";

  return (
    <header className="flex items-center">
      <Link href={hrefOf(addDays(monday, -7))} aria-label="Tuần trước" className={arrow}>
        <ChevronLeft aria-hidden className="size-5" />
      </Link>
      <div className="flex-1 text-center">
        <h1 className="text-lg leading-tight font-semibold">
          {shortDate(monday)} – {shortDate(sunday)}
        </h1>
        <p className="text-xs text-muted-foreground">
          {subtitle}
          {isThisWeek ? null : (
            <>
              {subtitle ? " · " : null}
              <Link href="/week" className="font-medium text-primary">
                Về tuần này
              </Link>
            </>
          )}
        </p>
      </div>
      <Link href={hrefOf(addDays(monday, 7))} aria-label="Tuần sau" className={arrow}>
        <ChevronRight aria-hidden className="size-5" />
      </Link>
    </header>
  );
}
