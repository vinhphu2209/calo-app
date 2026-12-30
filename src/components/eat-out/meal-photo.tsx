"use client";

import { Camera, Send, X } from "lucide-react";
import { type ChangeEvent, type ReactElement, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type Photo = { file: File; url: string };

/**
 * A photo to share with an AI app together with the prompt (ADR-0004). It stays on the phone: the
 * share sheet of the system hands it over, and the app itself never uploads it.
 */
export function MealPhoto({ prompt }: { prompt: string }): ReactElement {
  const [photo, setPhoto] = useState<Photo | null>(null);

  function choose(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    // The same photo can be chosen again after it was removed.
    event.target.value = "";
    if (!file) return;
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto({ file, url: URL.createObjectURL(file) });
  }

  function remove(): void {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(null);
  }

  return (
    <div className="flex flex-col gap-2">
      {photo ? (
        <div className="relative">
          {/* A file on the phone, so there is nothing for the image service of Next to do. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.url}
            alt="Ảnh bữa ăn"
            className="max-h-64 w-full rounded-2xl border object-cover"
          />
          <button
            type="button"
            aria-label="Bỏ ảnh"
            onClick={remove}
            className="absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-background/90 shadow-sm"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      ) : (
        <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-card text-base font-medium text-primary focus-within:ring-2 focus-within:ring-ring active:bg-muted">
          <Camera aria-hidden className="size-7" />
          Chụp hoặc chọn ảnh
          <input type="file" accept="image/*" onChange={choose} className="sr-only" />
        </label>
      )}
      {photo ? (
        <Button className="h-12 text-base" onClick={() => share(photo.file, prompt)}>
          <Send aria-hidden className="size-5" />
          Gửi ảnh và prompt cho AI
        </Button>
      ) : null}
    </div>
  );
}

async function share(file: File, prompt: string): Promise<void> {
  const data: ShareData = { files: [file], text: prompt };
  // Some AI apps take only the photo from the share sheet, so the prompt is ready to paste too.
  // Not awaited before sharing: iOS opens the sheet only as the direct answer to a tap.
  const copying = copy(prompt);
  if (typeof navigator.canShare !== "function" || !navigator.canShare(data)) {
    if (await copying) {
      toast.success("Máy này không gửi ảnh được từ app. Đã chép prompt, bạn tự đính kèm ảnh nhé.");
    } else {
      toast.error("Máy này không gửi ảnh được từ app. Bạn chép prompt rồi tự đính kèm ảnh nhé.");
    }
    return;
  }
  try {
    await navigator.share(data);
    if (await copying)
      toast.success("Nếu AI chỉ nhận được ảnh thì bạn dán prompt, app đã chép sẵn");
  } catch (error) {
    // The user closed the share sheet.
    if (error instanceof DOMException && error.name === "AbortError") return;
    toast.error("Chưa gửi được. Bạn chép prompt rồi tự đính kèm ảnh nhé.");
  }
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
