"use client";

import { Download, FileUp } from "lucide-react";
import { type ChangeEvent, type ReactElement, useState, useTransition } from "react";
import { toast } from "sonner";

import { BackHeader } from "@/components/shared/back-header";
import { errorMessage } from "@/components/shared/error-message";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { type Backup, BackupSchema, type DayKey, shortDate } from "@/lib/domain";
import { exportBackup, importBackup } from "@/server/actions/backup";

export function BackupScreen({ today }: { today: DayKey }): ReactElement {
  const [isExporting, startExport] = useTransition();
  const { isPending: isImporting, run } = useAction();
  const [backup, setBackup] = useState<Backup | null>(null);

  function download(): void {
    startExport(async () => {
      try {
        const result = await exportBackup();
        if (result.ok) await saveFile(result.data, `calo-${today}.json`);
        else toast.error(errorMessage(result.error.code));
      } catch {
        toast.error(errorMessage("unexpected"));
      }
    });
  }

  async function choose(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setBackup(await readBackup(file));
    // Allows choosing the same file again.
    input.value = "";
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <BackHeader title="Sao lưu" href="/more" />
      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Xuất ra file</h2>
        <p className="text-sm text-muted-foreground">
          Gồm món, nhật ký, mẫu ngày, cân nặng và mục tiêu.
        </p>
        <Button className="h-12 text-base" disabled={isExporting} onClick={download}>
          <Download aria-hidden className="size-5" />
          {isExporting ? "Đang tạo file…" : "Xuất file"}
        </Button>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Nhập từ file</h2>
        <p className="text-sm text-muted-foreground">
          Món trùng tên và những ngày có trong file sẽ được thay bằng dữ liệu của file. Phần còn lại
          giữ nguyên.
        </p>
        <label className="flex h-12 items-center justify-center gap-2 rounded-lg border font-medium focus-within:ring-3 focus-within:ring-ring/50 active:bg-muted">
          <FileUp aria-hidden className="size-5" />
          Chọn file
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={choose}
          />
        </label>
        {backup ? (
          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <p>{describe(backup)}</p>
            <Button
              className="h-12 text-base"
              disabled={isImporting}
              onClick={() =>
                run(
                  () => importBackup(backup),
                  "Đã nhập xong",
                  () => setBackup(null),
                )
              }
            >
              {isImporting ? "Đang nhập…" : "Nhập vào app"}
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function describe({ foods, portions, templates, weights }: Backup): string {
  const days = [...new Set(portions.map((portion) => portion.day))].sort();
  const [first, last] = [days[0], days.at(-1)];
  return [
    `${foods.length} món`,
    first && last ? `${days.length} ngày (${shortDate(first)}–${shortDate(last)})` : "0 ngày",
    `${templates.length} mẫu`,
    `${weights.length} lần cân`,
  ].join(" · ");
}

async function readBackup(file: File): Promise<Backup | null> {
  try {
    const parsed = BackupSchema.safeParse(JSON.parse(await file.text()));
    if (parsed.success) return parsed.data;
  } catch {
    // Not JSON: same message as a file of another app.
  }
  toast.error("File này không phải file sao lưu của Calo.");
  return null;
}

/** An installed iOS app has no downloads, so the share sheet comes first there. */
async function saveFile(backup: Backup, name: string): Promise<void> {
  const file = new File([JSON.stringify(backup, null, 1)], name, { type: "application/json" });
  const isInstalled = window.matchMedia("(display-mode: standalone)").matches;
  if (isInstalled && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // The share sheet can refuse when the tap is too long ago: fall back to a download.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
