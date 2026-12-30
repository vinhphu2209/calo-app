"use client";

import type { ReactElement } from "react";

import { Button } from "@/components/ui/button";

export type SaveMealBarProps = {
  isReusable: boolean;
  onReusable: (isReusable: boolean) => void;
  isDisabled: boolean;
  onSave: (isEaten: boolean) => void;
};

export function SaveMealBar({
  isReusable,
  onReusable,
  isDisabled,
  onSave,
}: SaveMealBarProps): ReactElement {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={isReusable}
          onChange={(event) => onReusable(event.target.checked)}
          className="size-5 shrink-0 accent-primary"
        />
        <span>
          Lưu để dùng lại
          <span className="block text-sm text-muted-foreground">
            Lần sau thêm bằng một chạm. Tắt thì món chỉ có trong nhật ký.
          </span>
        </span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          disabled={isDisabled}
          onClick={() => onSave(false)}
        >
          Dự định
        </Button>
        <Button
          type="button"
          className="h-12 text-base"
          disabled={isDisabled}
          onClick={() => onSave(true)}
        >
          Đã ăn
        </Button>
      </div>
    </div>
  );
}
