import type { Metadata } from "next";
import type { ReactElement } from "react";

import { WeekScreen } from "@/components/week/week-screen";
import { dayKeyOf, summarizeWeek, weekOf } from "@/lib/domain";
import { getBody } from "@/server/queries/body";
import { getPortions } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { dayParam } from "@/server/search-params";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Tuần" };

export default async function WeekPage({
  searchParams,
}: PageProps<"/week">): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const day = await dayParam(searchParams);
  const week = weekOf(day);
  const monday = week[0] ?? day;
  const sunday = week[6] ?? day;

  const [foods, portions, body] = await Promise.all([
    getFoods(supabase),
    getPortions(supabase, monday, sunday),
    getBody(supabase),
  ]);

  const summary = summarizeWeek({ week, portions, foods, body });
  const today = dayKeyOf(new Date());

  return (
    <WeekScreen key={monday} summary={summary} monday={monday} sunday={sunday} today={today} />
  );
}
