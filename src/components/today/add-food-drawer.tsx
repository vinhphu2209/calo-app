"use client";

import { ChevronLeft, Plus, Search, Store } from "lucide-react";
import Link from "next/link";
import { type ReactElement, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import {
  budgetOf,
  type DayKey,
  type DayTotals,
  type Food,
  FOOD_CATEGORIES,
  FOOD_CATEGORY_KEYS,
  type FoodCategory,
  type FoodUsage,
  formatNumber,
  formatQuantity,
  searchFoods,
  type Targets,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

import { BudgetHint } from "./budget-hint";
import { CalculatorKeypad } from "./calculator-keypad";
import { FoodFacts } from "./food-facts";
import { QuantityDisplay } from "./quantity-display";
import {
  isPossible,
  pressBackspace,
  pressKey,
  quantityInput,
  readExpression,
  readQuantity,
} from "./quantity-input";

export type NewPortion = {
  foodId: string;
  quantity: number;
  expression: string | null;
  isEaten: boolean;
};

export type AddFoodDrawerProps = {
  isOpen: boolean;
  day: DayKey;
  foods: readonly Food[];
  usage: Readonly<Record<string, FoodUsage>>;
  /** Quantities that the day already has, by food id. */
  quantities: Readonly<Record<string, number>>;
  totals: DayTotals;
  targets: Targets | null;
  /** What the one-tap buttons do at first; the user can change it in the list. */
  isEatenAtFirst: boolean;
  onAdd: (portion: NewPortion) => void;
  /** Adds the last quantity in one tap, so it can be undone. */
  onQuickAdd: (portion: NewPortion) => void;
  onClose: () => void;
};

export function AddFoodDrawer({
  isOpen,
  day,
  foods,
  usage,
  quantities,
  totals,
  targets,
  isEatenAtFirst,
  onAdd,
  onQuickAdd,
  onClose,
}: AddFoodDrawerProps): ReactElement {
  const [selected, setSelected] = useState<Food | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FoodCategory | null>(null);

  const [isQuickEaten, setIsQuickEaten] = useState(isEatenAtFirst);

  const byUsage = foods
    .filter((food) => !food.isArchived && (category === null || food.category === category))
    .toSorted((a, b) => (usage[b.id]?.days ?? 0) - (usage[a.id]?.days ?? 0));
  const found = searchFoods(byUsage, query);

  function close(): void {
    setSelected(null);
    setQuery("");
    setCategory(null);
    onClose();
  }

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && close()} showSwipeHandle>
      <DrawerContent className={selected ? undefined : "h-[calc(100dvh-6rem)]"}>
        {selected ? (
          <AddQuantity
            key={selected.id}
            food={selected}
            // Nothing for a food that the day has: one tap would double it.
            suggested={quantities[selected.id] ? 0 : (usage[selected.id]?.lastQuantity ?? 1)}
            existing={quantities[selected.id] ?? 0}
            totals={totals}
            targets={targets}
            onBack={() => setSelected(null)}
            onAdd={(portion) => {
              onAdd({ foodId: selected.id, ...portion });
              // Back to the list: a day is usually filled in with several foods in a row.
              setSelected(null);
              setQuery("");
            }}
          />
        ) : (
          <>
            <DrawerHeader className="relative">
              <DrawerTitle className="text-lg">Thêm món</DrawerTitle>
              <Link
                href={`/eat-out?day=${day}`}
                // Next keeps this page in memory, so the list would still be open after coming back.
                onClick={close}
                className="absolute right-4 -bottom-2 flex h-11 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-sm font-medium text-primary active:bg-primary/20"
              >
                <Store aria-hidden className="size-4" />
                Ăn ngoài
              </Link>
              <DrawerDescription className="sr-only">
                Chọn món, rồi nhập khối lượng
              </DrawerDescription>
            </DrawerHeader>
            <div className="flex flex-col gap-3 px-4 pt-3">
              <div className="relative">
                <Search
                  aria-hidden
                  className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  aria-label="Tìm món"
                  placeholder="Tìm món, không cần dấu"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="h-12 pl-10 text-base"
                />
              </div>
              <div className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 pb-2">
                {FOOD_CATEGORY_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={category === key}
                    onClick={() => setCategory(category === key ? null : key)}
                    className={cn(
                      "h-9 shrink-0 rounded-full border px-3.5 text-sm",
                      category === key && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {FOOD_CATEGORIES[key]}
                  </button>
                ))}
              </div>
              <div
                role="group"
                aria-label="Nút + ghi là"
                className="-mt-1 flex items-center gap-2 pb-2 text-sm"
              >
                <span aria-hidden className="flex-1 text-muted-foreground">
                  Nút + ghi lượng lần trước là
                </span>
                {[false, true].map((isEaten) => (
                  <button
                    key={String(isEaten)}
                    type="button"
                    aria-pressed={isQuickEaten === isEaten}
                    onClick={() => setIsQuickEaten(isEaten)}
                    className={cn(
                      "h-11 rounded-xl border px-3",
                      isQuickEaten === isEaten && "border-primary font-medium text-primary",
                    )}
                  >
                    {isEaten ? "Đã ăn" : "Dự định"}
                  </button>
                ))}
              </div>
            </div>
            <ul className="flex-1 divide-y overflow-y-auto overscroll-contain border-t pb-6">
              {found.map((food) => {
                const existing = quantities[food.id];
                const last = usage[food.id]?.lastQuantity;
                const lastText = last ? `${formatQuantity(last)} ${food.unit}` : "";
                return (
                  <li key={food.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setSelected(food)}
                      className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left active:bg-muted"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base">{food.name}</span>
                        <span className="block text-sm text-muted-foreground tabular-nums">
                          {food.nutrients.kcal === undefined
                            ? "?"
                            : formatNumber(food.nutrients.kcal)}
                          {" kcal/"}
                          {food.unit}
                        </span>
                      </span>
                      {existing ? (
                        <span className="text-sm font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                          {formatQuantity(existing)} {food.unit}
                        </span>
                      ) : null}
                    </button>
                    {last && !existing ? (
                      <button
                        type="button"
                        aria-label={`Thêm nhanh ${food.name} ${lastText}`}
                        onClick={() =>
                          onQuickAdd({
                            foodId: food.id,
                            quantity: last,
                            expression: null,
                            isEaten: isQuickEaten,
                          })
                        }
                        className="mr-4 flex h-11 shrink-0 items-center gap-1 rounded-xl bg-primary/10 px-3 text-sm font-medium text-primary tabular-nums active:bg-primary/20"
                      >
                        <Plus aria-hidden className="size-4" />
                        {lastText}
                      </button>
                    ) : null}
                  </li>
                );
              })}
              {found.length === 0 ? (
                <li className="flex flex-col items-center gap-3 px-6 py-10 text-center text-muted-foreground">
                  {foods.length === 0 ? "Bạn chưa có món nào." : "Không có món này."}
                  <Link href="/foods/new" onClick={close} className="font-medium text-primary">
                    Thêm món mới bằng AI
                  </Link>
                </li>
              ) : null}
            </ul>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}

type AddQuantityProps = {
  food: Food;
  suggested: number;
  existing: number;
  totals: DayTotals;
  targets: Targets | null;
  onBack: () => void;
  onAdd: (portion: Omit<NewPortion, "foodId">) => void;
};

function AddQuantity({
  food,
  suggested,
  existing,
  totals,
  targets,
  onBack,
  onAdd,
}: AddQuantityProps): ReactElement {
  const [input, setInput] = useState(() => quantityInput(suggested));
  const quantity = readQuantity(input);
  const next = existing + (isPossible(quantity) ? quantity : 0);
  const isValid = isPossible(quantity) && quantity > 0;

  function add(isEaten: boolean): void {
    if (!isValid) return;
    onAdd({ quantity, expression: readExpression(input), isEaten });
  }

  return (
    <>
      <DrawerHeader className="flex-row items-center gap-1 text-left">
        <button
          type="button"
          aria-label="Quay lại danh sách"
          onClick={onBack}
          className="-ml-3 flex size-11 items-center justify-center rounded-lg active:bg-muted"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <DrawerTitle className="truncate text-lg">{food.name}</DrawerTitle>
      </DrawerHeader>
      <div className="flex flex-col gap-3 p-4">
        <QuantityDisplay
          label={
            existing > 0 ? `Thêm vào ${formatQuantity(existing)} ${food.unit} đã có` : "Khối lượng"
          }
          unit={food.unit}
          input={input}
          isActive
        />
        <FoodFacts food={food} quantity={next} />
        {targets ? (
          <BudgetHint
            budget={budgetOf(totals, targets, food, { current: existing, next })}
            unit={food.unit}
            onFill={
              // With a part of it on the day already, the total would not be what is typed here.
              existing > 0 ? undefined : (fill) => setInput(quantityInput(fill))
            }
          />
        ) : null}
        <CalculatorKeypad
          onKey={(key) => setInput((current) => pressKey(current, key))}
          onBackspace={() => setInput(pressBackspace)}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="h-12 text-base"
            disabled={!isValid}
            onClick={() => add(false)}
          >
            Dự định
          </Button>
          <Button className="h-12 text-base" disabled={!isValid} onClick={() => add(true)}>
            Đã ăn
          </Button>
        </div>
      </div>
    </>
  );
}
