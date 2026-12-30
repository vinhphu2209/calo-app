import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";

import { EditTemplateScreen } from "@/components/more/edit-template-screen";
import { getTemplates } from "@/server/queries/days";
import { getFoods } from "@/server/queries/foods";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Sửa mẫu ngày" };

export default async function EditTemplatePage({
  params,
}: PageProps<"/more/templates/[id]">): Promise<ReactElement> {
  const { supabase } = await requireSession();
  const { id } = await params;
  const [templates, foods] = await Promise.all([getTemplates(supabase), getFoods(supabase)]);
  const template = templates.find((other) => other.id === id);
  if (!template) notFound();
  return <EditTemplateScreen key={JSON.stringify(template)} template={template} foods={foods} />;
}
