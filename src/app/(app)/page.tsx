import type { Metadata } from "next";
import type { ReactElement } from "react";

import { ServiceWorker } from "@/components/pwa/service-worker";
import { TodayScreen } from "@/components/today/today-screen";
import {
  addDays,
  countUsage,
  dayKeyOf,
  type FillSource,
  portionsOfDay,
  targetsOn,
  toLines,
  toPlannedItems,
  weekdayName,
} from "@/lib/domain";
import { getBody } from "@/server/queries/body";
import { getPortions, getTemplates } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { dayParam } from "@/server/search-params";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Hôm nay" };

/** Days to look back for the foods used most. */
const USAGE_DAYS = 30;
/** Days that the page kept for offline use can be opened on later (ADR-0005). */
const DAYS_AHEAD = 7;

export default async function TodayPage({ searchParams }: PageProps<"/">): Promise<ReactElement> {
  const { supabase, userId } = await requireSession();
  const day = await dayParam(searchParams);
  // Before the data is read, so that it is never newer than the data.
  const now = new Date();
  const today = dayKeyOf(now);
  const daysAhead = day === today ? DAYS_AHEAD : 0;
  const [foods, portions, templates, body] = await Promise.all([
    getFoods(supabase),
    getPortions(supabase, addDays(day, -USAGE_DAYS), addDays(day, daysAhead)),
    getTemplates(supabase),
    getBody(supabase),
  ]);

  const itemsOf = (source: typeof day) =>
    toPlannedItems(toLines(portionsOfDay(portions, source), foods));
  const hidden = new Set(foods.filter((food) => food.isArchived).map((food) => food.id));
  const sources: FillSource[] = [
    {
      key: "yesterday",
      kind: "yesterday",
      label: `Ngày trước (${weekdayName(addDays(day, -1))})`,
      items: itemsOf(addDays(day, -1)),
    },
    {
      key: "last-week",
      kind: "last-week",
      label: `${weekdayName(day)} tuần trước`,
      items: itemsOf(addDays(day, -7)),
    },
    ...templates.map((template) => ({
      key: template.id,
      kind: "template" as const,
      label: template.name,
      items: template.items.filter((item) => !hidden.has(item.foodId)),
    })),
  ];

  return (
    <>
      <ServiceWorker userId={userId} />
      <TodayScreen
        userId={userId}
        renderedAt={now.getTime()}
        day={day}
        today={today}
        foods={foods}
        days={Object.fromEntries(
          Array.from({ length: daysAhead + 1 }, (_, index) => {
            const key = addDays(day, index);
            return [key, portionsOfDay(portions, key)];
          }),
        )}
        usage={countUsage(portions.filter((portion) => portion.day <= day))}
        targets={targetsOn(day, body)}
        sources={sources}
      />
    </>
  );
}
