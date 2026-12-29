import type { Metadata } from "next";
import type { ReactElement } from "react";

import { TemplatesScreen } from "@/components/more/templates-screen";
import { getTemplates } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Mẫu ngày" };

export default async function TemplatesPage(): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const [templates, foods] = await Promise.all([getTemplates(supabase), getFoods(supabase)]);
  return <TemplatesScreen templates={templates} foods={foods} />;
}
