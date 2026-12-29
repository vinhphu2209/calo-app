import type { Metadata } from "next";
import type { ReactElement } from "react";

import { WeightScreen } from "@/components/weight/weight-screen";
import { dayKeyOf, targetsOn } from "@/lib/domain";
import { getBody } from "@/server/queries/body";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Cân nặng" };

export default async function WeightPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const body = await getBody(supabase);
  const today = dayKeyOf(new Date());
  return <WeightScreen today={today} weights={body.weights} targets={targetsOn(today, body)} />;
}
