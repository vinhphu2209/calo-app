import type { Metadata } from "next";
import type { ReactElement } from "react";

import { MoreScreen } from "@/components/more/more-screen";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Thêm" };

export default async function MorePage(): Promise<ReactElement> {
  await requireSession();
  return <MoreScreen />;
}
