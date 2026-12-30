import type { Metadata } from "next";
import type { ReactElement } from "react";

import { FillNutrientsScreen } from "@/components/foods/fill-nutrients-screen";
import { addDays, countUsage, dayKeyOf } from "@/lib/domain";
import { getPortions } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Bổ sung chỉ số" };

/** Days to look back for the foods used most. */
const USAGE_DAYS = 30;

export default async function FillNutrientsPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const today = dayKeyOf(new Date());
  const [foods, portions] = await Promise.all([
    getFoods(supabase),
    getPortions(supabase, addDays(today, -USAGE_DAYS), today),
  ]);
  const usage = countUsage(portions);
  return (
    <FillNutrientsScreen
      foods={foods
        .filter((food) => !food.isArchived)
        .toSorted((a, b) => (usage[b.id]?.days ?? 0) - (usage[a.id]?.days ?? 0))}
    />
  );
}
