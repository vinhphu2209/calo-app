"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { type FormEvent, type ReactElement, useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/components/shared/error-message";
import { NumberField } from "@/components/shared/number-field";
import { readNumberField } from "@/components/shared/number-text";
import { totalText } from "@/components/shared/total-text";
import { dismissUndo, showUndo } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAction } from "@/hooks/use-action";
import { useCurrentDay } from "@/hooks/use-current-day";
import {
  type DayKey,
  formatNumber,
  formatQuantity,
  shortDate,
  type Targets,
  weekdayName,
  type Weight,
  WeightSchema,
} from "@/lib/domain";
import { deleteWeight, saveWeight } from "@/server/actions/body";

import { WeightChart } from "./weight-chart";

export type WeightScreenProps = {
  today: DayKey;
  /** Oldest first. */
  weights: readonly Weight[];
  targets: Targets | null;
  /** Mean calories of the last seven days that have food. */
  recent: { kcal: number | null; days: number; isPartial: boolean };
};

const SHOWN = 30;

export function WeightScreen({
  weights,
  targets,
  recent,
  ...props
}: WeightScreenProps): ReactElement {
  const today = useCurrentDay(props.today);
  const { isPending, run } = useAction();
  // The app can stay open overnight: a day chosen yesterday must not get the weight of today.
  const [chosen, setChosen] = useState<{ day: string; on: DayKey } | null>(null);
  const day = chosen?.on === today ? chosen.day : today;
  const [kg, setKg] = useState("");
  const latest = weights.at(-1);

  function submit(event: FormEvent): void {
    event.preventDefault();
    const parsed = WeightSchema.safeParse({ day, kg: readNumberField(kg) });
    if (!parsed.success || parsed.data.day > today) {
      toast.error(errorMessage("invalid_input"));
      return;
    }
    dismissUndo();
    run(
      () => saveWeight(parsed.data),
      "Đã lưu cân nặng",
      () => {
        setKg("");
        setChosen(null);
      },
    );
  }

  function remove(weight: Weight): void {
    run(
      () => deleteWeight(weight.day),
      null,
      () =>
        showUndo(`Đã xóa cân nặng ngày ${shortDate(weight.day)}`, () =>
          run(() => saveWeight(weight), "Đã khôi phục"),
        ),
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <h1 className="text-xl font-semibold">Cân nặng</h1>
      <form onSubmit={submit} className="flex items-end gap-2">
        <div className="flex-1">
          <NumberField
            label="Cân nặng"
            unit="kg"
            value={kg}
            placeholder={latest ? formatQuantity(latest.kg) : "Ví dụ 60,5"}
            onChange={setKg}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="weight-day">Ngày</Label>
          <Input
            id="weight-day"
            type="date"
            value={day}
            max={today}
            required
            onChange={(event) => setChosen({ day: event.target.value, on: today })}
            className="h-12 appearance-none text-base"
          />
        </div>
        <Button type="submit" className="h-12 px-5 text-base" disabled={isPending || kg === ""}>
          Lưu
        </Button>
      </form>

      {targets ? (
        <p className="rounded-2xl bg-muted px-4 py-3 text-sm">
          Mục tiêu hiện tại:{" "}
          <strong className="tabular-nums">{formatNumber(targets.kcal)} kcal</strong> và{" "}
          <strong className="tabular-nums">{formatNumber(targets.protein)} g đạm</strong> mỗi ngày,
          tự tính lại theo cân nặng mới nhất.
          {recent.kcal !== null ? (
            <>
              {" "}
              {recent.days} ngày gần đây bạn ăn trung bình{" "}
              <strong className="tabular-nums">
                {totalText(recent.kcal, recent.isPartial, formatNumber)} kcal
              </strong>
              .
            </>
          ) : null}
        </p>
      ) : (
        <Link href="/more/goal" className="rounded-2xl bg-muted px-4 py-3 text-sm text-primary">
          Đặt mục tiêu để app tính calo theo cân nặng
        </Link>
      )}

      {weights.length > 1 ? <WeightChart weights={weights} today={today} /> : null}

      {weights.length > 0 ? (
        <ul aria-label="Các lần cân" className="divide-y rounded-2xl border bg-card">
          {weights
            .toReversed()
            .slice(0, SHOWN)
            .map((weight, index, shown) => {
              const before = shown[index + 1];
              return (
                <li key={weight.day} className="flex min-h-14 items-center gap-3 pr-2 pl-4">
                  <span className="flex-1 text-sm text-muted-foreground">
                    {weekdayName(weight.day)}, {shortDate(weight.day)}
                  </span>
                  {before ? (
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {signed(weight.kg - before.kg)}
                    </span>
                  ) : null}
                  <span className="font-medium tabular-nums">{formatQuantity(weight.kg)} kg</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 text-muted-foreground"
                    aria-label={`Xóa cân nặng ngày ${shortDate(weight.day)}`}
                    disabled={isPending}
                    onClick={() => remove(weight)}
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </Button>
                </li>
              );
            })}
        </ul>
      ) : (
        <p className="py-10 text-center text-muted-foreground">Chưa có lần cân nào.</p>
      )}
    </div>
  );
}

function signed(change: number): string {
  const size = formatQuantity(Math.abs(change));
  if (size === "0") return "±0";
  return `${change > 0 ? "+" : "−"}${size}`;
}
