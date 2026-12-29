import type { Metadata } from "next";
import type { ReactElement } from "react";

import { BackupScreen } from "@/components/backup/backup-screen";
import { dayKeyOf } from "@/lib/domain";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Sao lưu" };

export default async function BackupPage(): Promise<ReactElement> {
  await requireSession();
  return <BackupScreen today={dayKeyOf(new Date())} />;
}
