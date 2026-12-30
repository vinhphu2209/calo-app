"use client";

import { ChevronRight, Plus, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { type ReactElement, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type Food,
  FOOD_CATEGORIES,
  FOOD_CATEGORY_KEYS,
  formatAmount,
  formatNumber,
  missingNutrients,
  NUTRIENT_KEYS,
  searchFoods,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

export function FoodsScreen({ foods }: { foods: readonly Food[] }): ReactElement {
  const [query, setQuery] = useState("");
  const found = searchFoods(foods, query);
  const shown = found.filter((food) => !food.isArchived);
  const lacking = foods.filter((food) => !food.isArchived && missingNutrients(food).length > 0);
  const hidden = found.filter((food) => food.isArchived);
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Món</h1>
        <Link href="/foods/new" className={cn(buttonVariants(), "h-11 px-4 text-base")}>
          <Plus aria-hidden className="size-5" />
          Món mới
        </Link>
      </div>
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
      {lacking.length > 0 && query === "" ? (
        <Link
          href="/foods/fill"
          className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-4 py-2 active:bg-muted"
        >
          <Sparkles aria-hidden className="size-5 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Bổ sung chỉ số còn thiếu</span>
            <span className="block text-sm text-muted-foreground">
              {lacking.length} món chưa đủ, nhờ AI điền giúp
            </span>
          </span>
          <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
        </Link>
      ) : null}
      {FOOD_CATEGORY_KEYS.map((category) => (
        <FoodGroup
          key={category}
          title={FOOD_CATEGORIES[category]}
          foods={shown.filter((food) => food.category === category)}
        />
      ))}
      <FoodGroup title="Đã ẩn" foods={hidden} />
      {found.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {foods.length === 0
            ? "Chưa có món nào. Bấm Món mới để thêm bằng AI, hoặc nhập từ file trong tab Thêm."
            : "Không có món này."}
        </p>
      ) : null}
    </div>
  );
}

function FoodGroup({ title, foods }: { title: string; foods: Food[] }): ReactElement | null {
  if (foods.length === 0) return null;
  return (
    <section aria-label={title}>
      <h2 className="mb-1 px-1 text-sm font-medium text-muted-foreground">{title}</h2>
      <ul className="divide-y rounded-2xl border bg-card">
        {foods.map((food) => {
          const { kcal, protein } = food.nutrients;
          const known = NUTRIENT_KEYS.filter((key) => food.nutrients[key] !== undefined).length;
          return (
            <li key={food.id}>
              <Link
                href={`/foods/${food.id}`}
                className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{food.name}</span>
                  <span className="block text-sm text-muted-foreground tabular-nums">
                    {kcal === undefined ? "?" : formatNumber(kcal)} kcal ·{" "}
                    {protein === undefined ? "?" : formatAmount(protein)} g đạm / {food.unit}
                  </span>
                </span>
                {known < NUTRIENT_KEYS.length ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {known}/{NUTRIENT_KEYS.length}
                    <span className="sr-only"> chỉ số có số liệu</span>
                  </span>
                ) : null}
                <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
