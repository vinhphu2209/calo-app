"use client";

import { type FormEvent, type ReactElement, useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/components/shared/error-message";
import { NumberField } from "@/components/shared/number-field";
import { readNumberField, toNumberField } from "@/components/shared/number-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FOOD_CATEGORIES,
  FOOD_CATEGORY_KEYS,
  type FoodCategory,
  type FoodFields,
  FoodFieldsSchema,
  NUTRIENT_KEYS,
  type NutrientGroup,
  NUTRIENTS,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

export type FoodFormProps = {
  initial: FoodFields | null;
  isPending: boolean;
  onSubmit: (fields: FoodFields) => void;
};

const GROUPS: Record<NutrientGroup, string> = {
  macro: "Năng lượng và đa lượng",
  mineral: "Vi chất",
  amino: "Axit amin",
};

export function FoodForm({ initial, isPending, onSubmit }: FoodFormProps): ReactElement {
  const [name, setName] = useState(initial?.name ?? "");
  const [unit, setUnit] = useState(initial?.unit ?? "lạng");
  const [category, setCategory] = useState<FoodCategory>(initial?.category ?? "other");
  const [isAnimal, setIsAnimal] = useState(initial?.isAnimal ?? false);
  const [price, setPrice] = useState(toNumberField(initial?.price));
  const [dailyMax, setDailyMax] = useState(toNumberField(initial?.dailyMax));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(NUTRIENT_KEYS.map((key) => [key, toNumberField(initial?.nutrients[key])])),
  );

  function submit(event: FormEvent): void {
    event.preventDefault();
    const nutrients = Object.fromEntries(
      NUTRIENT_KEYS.flatMap((key) => {
        const value = readNumberField(values[key] ?? "");
        return value === null ? [] : [[key, value]];
      }),
    );
    const parsed = FoodFieldsSchema.safeParse({
      name,
      unit,
      category,
      isAnimal,
      nutrients,
      price: readNumberField(price, { isWhole: true }),
      dailyMax: readNumberField(dailyMax),
    });
    if (parsed.success) onSubmit(parsed.data);
    else toast.error(errorMessage("invalid_input"));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="food-name">Tên món</Label>
          <Input
            id="food-name"
            value={name}
            required
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            className="h-12 text-base"
          />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Nhóm</legend>
          <div className="flex flex-wrap gap-2">
            {FOOD_CATEGORY_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
                className={cn(
                  "h-10 rounded-full border px-3.5 text-sm",
                  category === key && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {FOOD_CATEGORIES[key]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="food-unit">Đơn vị</Label>
            <Input
              id="food-unit"
              value={unit}
              required
              maxLength={20}
              autoCapitalize="none"
              onChange={(event) => setUnit(event.target.value)}
              className="h-12 text-base"
            />
          </div>
          <NumberField
            label="Tối đa mỗi ngày"
            unit={unit}
            value={dailyMax}
            placeholder="Không giới hạn"
            onChange={setDailyMax}
          />
          <NumberField
            label="Giá"
            unit={`đ/${unit}`}
            value={price}
            placeholder="Chưa rõ"
            onChange={setPrice}
          />
          <label className="flex min-h-12 items-center gap-3 self-end">
            <input
              type="checkbox"
              checked={isAnimal}
              onChange={(event) => setIsAnimal(event.target.checked)}
              className="size-5 accent-primary"
            />
            Đạm động vật
          </label>
        </div>
      </div>

      <p className="-mb-3 text-sm text-muted-foreground">
        Chỉ số tính cho 1 {unit || "đơn vị"}. Không biết thì để trống, đừng ghi 0.
      </p>
      {(Object.keys(GROUPS) as NutrientGroup[]).map((group) => (
        <fieldset key={group}>
          <legend className="mb-2 font-medium">{GROUPS[group]}</legend>
          <div className="grid grid-cols-2 gap-3">
            {NUTRIENT_KEYS.filter((key) => NUTRIENTS[key].group === group).map((key) => (
              <NumberField
                key={key}
                label={NUTRIENTS[key].label}
                unit={NUTRIENTS[key].unit}
                value={values[key] ?? ""}
                placeholder="?"
                onChange={(value) => setValues((current) => ({ ...current, [key]: value }))}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <Button type="submit" className="h-12 text-base" disabled={isPending}>
        Lưu
      </Button>
    </form>
  );
}
