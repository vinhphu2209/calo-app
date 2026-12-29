"use client";

import { Copy, Plus } from "lucide-react";
import { type ReactElement, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/components/shared/error-message";
import { Button } from "@/components/ui/button";
import { useRefreshOnNewDay } from "@/hooks/use-refresh-on-new-day";
import {
  addPortion,
  type DayKey,
  eatenTimeOn,
  type Food,
  type FoodPortions,
  type FoodUsage,
  type Portion,
  setEaten,
  sumDay,
  type Targets,
  toCounted,
  toLines,
  toPlannedItems,
} from "@/lib/domain";
import { addPlanned, saveFoodDay, saveTemplate } from "@/server/actions/day";

import { AddFoodDrawer, type NewPortion } from "./add-food-drawer";
import { DayActionsDrawer } from "./day-actions-drawer";
import { DayHeader } from "./day-header";
import { EditLineDrawer } from "./edit-line-drawer";
import { FillOptions, type FillSource } from "./fill-options";
import { FoodLine } from "./food-line";
import { SummaryCard } from "./summary-card";

export type TodayScreenProps = {
  day: DayKey;
  today: DayKey;
  foods: Food[];
  portions: FoodPortions;
  usage: Record<string, FoodUsage>;
  targets: Targets | null;
  sources: FillSource[];
};

export function TodayScreen({
  day,
  today,
  foods,
  portions: savedPortions,
  usage,
  targets,
  sources,
}: TodayScreenProps): ReactElement {
  useRefreshOnNewDay(today);
  const [isPending, startTransition] = useTransition();
  // Every tap shows at once; the server's answer replaces it, or takes it back after an error.
  const [portions, showPortions] = useOptimistic(
    savedPortions,
    (current, change: FoodPortions) => ({ ...current, ...change }),
  );
  const [openFoodId, setOpenFoodId] = useState<string | null>(null);
  const [openDrawer, setOpenDrawer] = useState<"add" | "actions" | null>(null);

  const lines = toLines(portions, foods);
  const totals = sumDay(toCounted(lines));
  const quantities = Object.fromEntries(lines.map(({ food, sums }) => [food.id, sums.total]));

  function run(work: () => Promise<void>): void {
    startTransition(async () => {
      try {
        await work();
      } catch {
        // The request never reached the server, usually because the phone is offline.
        toast.error("Chưa lưu được, bạn kiểm tra mạng rồi thử lại nhé.");
      }
    });
  }

  function save(foodId: string, next: Portion[]): void {
    run(async () => {
      showPortions({ [foodId]: next });
      const result = await saveFoodDay({ day, foodId, portions: next });
      if (!result.ok) toast.error(errorMessage(result.error.code));
    });
  }

  function add({ foodId, quantity, expression, isEaten }: NewPortion): void {
    const eatenAt = isEaten ? eatenTimeOn(day, new Date()) : null;
    save(foodId, addPortion(portions[foodId] ?? [], { quantity, expression, eatenAt }));
  }

  function fill(source: FillSource): void {
    run(async () => {
      const result = await addPlanned({ day, items: source.items });
      if (result.ok) {
        toast.success(
          result.data === 0 ? "Ngày này đã có đủ các món đó" : `Đã thêm ${result.data} món`,
        );
        setOpenDrawer(null);
      } else {
        toast.error(errorMessage(result.error.code));
      }
    });
  }

  function storeTemplate(name: string): void {
    run(async () => {
      const result = await saveTemplate({ name, items: toPlannedItems(lines) });
      if (result.ok) {
        toast.success(`Đã lưu mẫu ${name}`);
        setOpenDrawer(null);
      } else {
        toast.error(errorMessage(result.error.code));
      }
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-24">
      <DayHeader day={day} today={today} />
      <SummaryCard totals={totals} targets={targets} />

      {lines.length === 0 ? (
        <section aria-label="Lấy món có sẵn" className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-medium text-muted-foreground">
            Ngày này chưa có món. Lấy sẵn từ:
          </h2>
          <FillOptions sources={sources} isPending={isPending} onFill={fill} />
        </section>
      ) : (
        <section aria-label="Các món trong ngày">
          <div className="flex items-center justify-between pl-1">
            <h2 className="text-sm font-medium text-muted-foreground">{lines.length} món</h2>
            <button
              type="button"
              onClick={() => setOpenDrawer("actions")}
              className="flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-primary"
            >
              <Copy aria-hidden className="size-4" />
              Lấy món, lưu mẫu
            </button>
          </div>
          <ul className="divide-y rounded-2xl border bg-card">
            {lines.map((line) => (
              <FoodLine
                key={line.food.id}
                line={line}
                onOpen={() => setOpenFoodId(line.food.id)}
                onToggleEaten={() =>
                  save(
                    line.food.id,
                    setEaten(
                      line.portions,
                      line.sums.left === 0 ? 0 : line.sums.total,
                      eatenTimeOn(day, new Date()),
                    ),
                  )
                }
              />
            ))}
          </ul>
        </section>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mb-16 bg-linear-to-t from-background from-60% px-4 pt-6 pb-safe">
        <Button
          className="pointer-events-auto mx-auto mb-3 flex h-13 w-full max-w-md rounded-xl text-base"
          onClick={() => setOpenDrawer("add")}
        >
          <Plus aria-hidden className="size-5" />
          Thêm món
        </Button>
      </div>

      <AddFoodDrawer
        isOpen={openDrawer === "add"}
        foods={foods}
        usage={usage}
        quantities={quantities}
        onAdd={add}
        onClose={() => setOpenDrawer(null)}
      />
      <EditLineDrawer
        line={lines.find(({ food }) => food.id === openFoodId) ?? null}
        getEatenTime={() => eatenTimeOn(day, new Date())}
        onSave={save}
        onClose={() => setOpenFoodId(null)}
      />
      <DayActionsDrawer
        isOpen={openDrawer === "actions"}
        sources={sources}
        isPending={isPending}
        onFill={fill}
        onSaveTemplate={storeTemplate}
        onClose={() => setOpenDrawer(null)}
      />
    </div>
  );
}
