import type { Metadata } from "next";
import type { ReactElement } from "react";

import { FoodsScreen } from "@/components/foods/foods-screen";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Món" };

export default async function FoodsPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  return <FoodsScreen foods={await getFoods(supabase)} />;
}
