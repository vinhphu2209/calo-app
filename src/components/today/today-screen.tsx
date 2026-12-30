"use client";

import { CheckCheck, CloudOff, Copy, Plus } from "lucide-react";
import { type ReactElement, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/components/shared/error-message";
import { dismissUndo, showUndo } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { useCurrentDay } from "@/hooks/use-current-day";
import { useNewestToday } from "@/hooks/use-newest-today";
import { usePendingDays } from "@/hooks/use-pending-days";
import { useSendPending } from "@/hooks/use-send-pending";
import {
  addPortion,
  eatenTimeOn,
  type ErrorCode,
  type FillSource,
  type FoodPortions,
  formatQuantity,
  type Portion,
  setEaten,
  sumDay,
  toCounted,
  toLines,
  toPlannedItems,
} from "@/lib/domain";
import type { TodayData } from "@/lib/offline/known-today";
import { saveChange, withPending } from "@/lib/offline/pending-days";
import { addPlanned, saveFoodDay, saveTemplate } from "@/server/actions/day";

import { AddFoodDrawer, type NewPortion } from "./add-food-drawer";
import { DayActionsDrawer } from "./day-actions-drawer";
import { DayHeader } from "./day-header";
import { EditLineDrawer } from "./edit-line-drawer";
import { FillOptions } from "./fill-options";
import { FoodLine } from "./food-line";
import { SummaryCard } from "./summary-card";

/** `days` has the portions of the day; for today also those of the next days, for offline use. */
export type TodayScreenProps = TodayData & { userId: string };

/** Picks the day to show: the page kept for offline use can be from an earlier day (ADR-0005). */
export function TodayScreen({ userId, ...data }: TodayScreenProps): ReactElement {
  const { days, ...props } = useNewestToday(userId, data);
  const today = useCurrentDay(props.today);
  const isOld = props.day === props.today && today !== props.today;
  const day = isOld ? today : props.day;
  const portions = days[day];
  if (!portions) {
    return (
      <p data-today className="px-6 py-20 text-center text-muted-foreground">
        Dữ liệu trên máy đã quá cũ. App sẽ tự tải lại khi có mạng.
      </p>
    );
  }
  // "The day before" and "last week" were looked up for the earlier day.
  const sources = isOld ? props.sources.filter(({ kind }) => kind === "template") : props.sources;
  return (
    <DayScreen
      key={day}
      {...props}
      userId={userId}
      day={day}
      today={today}
      portions={portions}
      sources={sources}
    />
  );
}

type DayScreenProps = Omit<TodayScreenProps, "days"> & { portions: FoodPortions };

function DayScreen({
  userId,
  day,
  today,
  foods,
  portions: savedPortions,
  usage,
  targets,
  sources,
}: DayScreenProps): ReactElement {
  const [isPending, startTransition] = useTransition();
  // Every tap shows at once; the server's answer replaces it, or takes it back after an error.
  const [shown, showPortions] = useOptimistic(savedPortions, (current, change: FoodPortions) => ({
    ...current,
    ...change,
  }));
  const pending = usePendingDays(userId);
  const portions = withPending(shown, pending, day);
  const [isSignedOut, setIsSignedOut] = useState(false);
  useSendPending(userId, () => showPortions(withPending({}, pending, day)), setIsSignedOut);
  const [openFoodId, setOpenFoodId] = useState<string | null>(null);
  const [openDrawer, setOpenDrawer] = useState<"add" | "actions" | null>(null);

  const lines = toLines(portions, foods);
  const notEaten = lines.filter(({ sums }) => sums.left > 0);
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

  /** With a message, the change can be undone. */
  function save(changes: Readonly<Record<string, Portion[]>>, message?: string): void {
    const before = Object.fromEntries(
      Object.keys(changes).map((foodId) => [foodId, [...(portions[foodId] ?? [])]]),
    );
    if (message === undefined) dismissUndo();
    else showUndo(message, () => save(before));
    run(async () => {
      showPortions(changes);
      const results = await Promise.all(
        Object.entries(changes).map(([foodId, next]) =>
          saveChange(userId, { day, foodId, portions: next }, saveFoodDay),
        ),
      );
      setIsSignedOut(results.includes("unauthenticated"));
      const refused = results.find(
        (result): result is ErrorCode =>
          result !== "sent" && result !== "waiting" && result !== "unauthenticated",
      );
      if (refused) toast.error(errorMessage(refused));
    });
  }

  function add({ foodId, quantity, expression, isEaten }: NewPortion, message?: string): void {
    const eatenAt = isEaten ? eatenTimeOn(day, new Date()) : null;
    const next = addPortion(portions[foodId] ?? [], { quantity, expression, eatenAt });
    save({ [foodId]: next }, message);
  }

  function quickAdd(portion: NewPortion): void {
    const food = foods.find(({ id }) => id === portion.foodId);
    if (!food) return;
    add(portion, `Đã thêm ${food.name} ${formatQuantity(portion.quantity)} ${food.unit}`);
  }

  function eatAll(): void {
    const now = eatenTimeOn(day, new Date());
    const changes = notEaten.map((line) => [
      line.food.id,
      setEaten(line.portions, line.sums.total, now),
    ]);
    save(Object.fromEntries(changes), `Đã đánh dấu ăn hết ${notEaten.length} món`);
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
    <div data-today className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-24">
      <DayHeader day={day} today={today} />
      {pending.length > 0 && !isPending ? (
        <p
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm"
        >
          <CloudOff aria-hidden className="size-4" />
          {isSignedOut ? (
            <span>
              {pending.length} thay đổi giữ trên máy. Phiên đăng nhập đã hết hạn,{" "}
              {/* A full page load, because the proxy decides whether the session is over. */}
              <a href="/login" className="font-medium text-primary underline">
                đăng nhập lại
              </a>{" "}
              để gửi.
            </span>
          ) : (
            `${pending.length} thay đổi giữ trên máy, chờ có mạng để gửi`
          )}
        </p>
      ) : null}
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
            <h2 className="flex-1 text-sm font-medium text-muted-foreground">{lines.length} món</h2>
            {day <= today && notEaten.length > 0 ? (
              <button
                type="button"
                onClick={eatAll}
                className="mr-3 flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-primary"
              >
                <CheckCheck aria-hidden className="size-4" />
                Đã ăn hết
              </button>
            ) : null}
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
                  save({
                    [line.food.id]: setEaten(
                      line.portions,
                      line.sums.left === 0 ? 0 : line.sums.total,
                      eatenTimeOn(day, new Date()),
                    ),
                  })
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
        totals={totals}
        targets={targets}
        isEatenAtFirst={day <= today}
        onAdd={(portion) => add(portion)}
        onQuickAdd={quickAdd}
        onClose={() => setOpenDrawer(null)}
      />
      <EditLineDrawer
        line={lines.find(({ food }) => food.id === openFoodId) ?? null}
        totals={totals}
        targets={targets}
        getEatenTime={() => eatenTimeOn(day, new Date())}
        onSave={(foodId, next) => {
          const name = foods.find(({ id }) => id === foodId)?.name ?? "món";
          save({ [foodId]: next }, next.length === 0 ? `Đã xóa ${name}` : undefined);
        }}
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
