import type { Metadata } from "next";
import type { ReactElement } from "react";

import { WeightScreen } from "@/components/weight/weight-screen";
import { addDays, dayKeyOf, summarizeWeek, targetsOn } from "@/lib/domain";
import { getBody } from "@/server/queries/body";
import { getPortions } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Cân nặng" };

export default async function WeightPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const today = dayKeyOf(new Date());
  // Without today, which is not over yet.
  const week = Array.from({ length: 7 }, (_, index) => addDays(today, index - 7));
  const [body, foods, portions] = await Promise.all([
    getBody(supabase),
    getFoods(supabase),
    getPortions(supabase, addDays(today, -7), addDays(today, -1)),
  ]);
  const { averages, days } = summarizeWeek({ week, portions, foods, body });
  return (
    <WeightScreen
      today={today}
      weights={body.weights}
      targets={targetsOn(today, body)}
      recent={{
        kcal: averages.nutrients.kcal,
        days: averages.daysWithFood,
        isPartial: days.some(({ totals }) => totals.nutrients.kcal.missing.length > 0),
      }}
    />
  );
}
