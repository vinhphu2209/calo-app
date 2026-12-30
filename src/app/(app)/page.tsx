import type { Metadata } from "next";
import type { ReactElement } from "react";

import { ServiceWorker } from "@/components/pwa/service-worker";
import { TodayScreen } from "@/components/today/today-screen";
import { addDays, countUsage, dayKeyOf, portionsOfDay, targetsOn } from "@/lib/domain";
import { KNOWN_DAYS } from "@/lib/offline/known-today";
import { getBody } from "@/server/queries/body";
import { getPortions, getTemplates } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { dayParam } from "@/server/search-params";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Hôm nay" };

/** Days to look back for the foods used most. */
const USAGE_DAYS = 30;

export default async function TodayPage({ searchParams }: PageProps<"/">): Promise<ReactElement> {
  const { supabase, userId } = await requireSession();
  const day = await dayParam(searchParams);
  // Before the data is read, so that it is never newer than the data.
  const now = new Date();
  const today = dayKeyOf(now);
  const around = day === today ? KNOWN_DAYS : 0;
  const [foods, portions, templates, body] = await Promise.all([
    getFoods(supabase),
    getPortions(supabase, addDays(day, -USAGE_DAYS), addDays(day, around)),
    getTemplates(supabase),
    getBody(supabase),
  ]);
  // Another day only needs what it can be filled in from.
  const shown =
    day === today
      ? Array.from({ length: 2 * around + 1 }, (_, index) => addDays(day, index - around))
      : [addDays(day, -7), addDays(day, -1), day];

  return (
    <>
      <ServiceWorker userId={userId} />
      <TodayScreen
        userId={userId}
        renderedAt={now.getTime()}
        day={day}
        today={today}
        foods={foods}
        days={Object.fromEntries(shown.map((key) => [key, portionsOfDay(portions, key)]))}
        usage={countUsage(portions.filter((portion) => portion.day <= day))}
        targets={Object.fromEntries(shown.map((key) => [key, targetsOn(key, body)]))}
        templates={templates}
      />
    </>
  );
}
