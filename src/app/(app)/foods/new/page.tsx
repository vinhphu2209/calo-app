import type { Metadata } from "next";
import type { ReactElement } from "react";

import { NewFoodsScreen } from "@/components/foods/new-foods-screen";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Thêm món mới" };

export default async function NewFoodsPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const foods = await getFoods(supabase);
  return <NewFoodsScreen existingNames={foods.map((food) => food.name)} />;
}
