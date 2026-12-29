import {
  ArchiveRestore,
  ChevronRight,
  CopyCheck,
  LogOut,
  type LucideIcon,
  Target,
} from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

import { signOut } from "@/server/actions/auth";

const LINKS: { href: string; label: string; hint: string; icon: LucideIcon }[] = [
  {
    href: "/more/goal",
    label: "Mục tiêu",
    hint: "Giảm, giữ hay tăng cân; calo và các ngưỡng",
    icon: Target,
  },
  {
    href: "/more/templates",
    label: "Mẫu ngày",
    hint: "Các ngày đã lưu để điền nhanh",
    icon: CopyCheck,
  },
  {
    href: "/more/backup",
    label: "Sao lưu",
    hint: "Xuất hoặc nhập toàn bộ dữ liệu",
    icon: ArchiveRestore,
  },
];

export function MoreScreen(): ReactElement {
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <h1 className="text-xl font-semibold">Thêm</h1>
      <ul className="divide-y rounded-2xl border bg-card">
        {LINKS.map(({ href, label, hint, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-muted"
            >
              <Icon aria-hidden className="size-5 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                <span className="block text-sm text-muted-foreground">{hint}</span>
              </span>
              <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <form action={signOut}>
        <button
          type="submit"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border bg-card font-medium text-destructive active:bg-muted"
        >
          <LogOut aria-hidden className="size-5" />
          Đăng xuất
        </button>
      </form>
    </div>
  );
}
