import type { Metadata } from "next";
import type { ReactElement } from "react";

import { GoalScreen } from "@/components/goals/goal-screen";
import { dayKeyOf, inForceOn } from "@/lib/domain";
import { getBody } from "@/server/queries/body";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Mục tiêu" };

export default async function GoalPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const { profile, goals, weights } = await getBody(supabase);
  const today = dayKeyOf(new Date());
  return (
    <GoalScreen
      today={today}
      profile={profile}
      goal={inForceOn(goals, today, (goal) => goal.effectiveFrom)}
      kg={inForceOn(weights, today, (weight) => weight.day)?.kg ?? null}
    />
  );
}
