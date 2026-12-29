import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";

import { EditFoodScreen } from "@/components/foods/edit-food-screen";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Sửa món" };

export default async function EditFoodPage({
  params,
}: PageProps<"/foods/[id]">): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const { id } = await params;
  const food = (await getFoods(supabase)).find((other) => other.id === id);
  if (!food) notFound();
  return <EditFoodScreen food={food} />;
}
