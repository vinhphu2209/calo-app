import type { Metadata } from "next";
import type { ReactElement } from "react";

import { EatOutScreen } from "@/components/eat-out/eat-out-screen";
import { dayKeyOf } from "@/lib/domain";
import { getFoods } from "@/server/queries/foods";
import { dayParam } from "@/server/search-params";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Ăn ngoài" };

export default async function EatOutPage({
  searchParams,
}: PageProps<"/eat-out">): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const day = await dayParam(searchParams);
  const foods = await getFoods(supabase);
  return (
    <EatOutScreen
      key={day}
      day={day}
      today={dayKeyOf(new Date())}
      existingNames={foods.map((food) => food.name)}
    />
  );
}
