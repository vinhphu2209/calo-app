"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

import { BackHeader } from "@/components/shared/back-header";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import {
  buildFoodPrompt,
  FOOD_CATEGORIES,
  NUTRIENT_KEYS,
  parsePastedFoods,
  type PastedFood,
} from "@/lib/domain";
import { createFoods } from "@/server/actions/foods";

import { AnswerField, CopyPrompt, FoodNotes, NutrientAmounts } from "./ai-prompt";

/** Adds foods from the answer of any AI chat (ADR-0004). */
export function NewFoodsScreen({ existingNames }: { existingNames: string[] }): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [names, setNames] = useState("");
  const [answer, setAnswer] = useState("");
  const result = parsePastedFoods(answer);
  const { foods } = result;
  const taken = new Set(existingNames);
  const fresh = foods.filter(
    ({ fields }, index) =>
      !taken.has(fields.name) &&
      foods.findIndex((other) => other.fields.name === fields.name) === index,
  );

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <BackHeader title="Món mới" href="/foods" />

      <section className="flex flex-col gap-2">
        <Label htmlFor="names" className="text-base">
          1. Tên món cần hỏi
        </Label>
        <Textarea
          id="names"
          rows={3}
          value={names}
          onChange={(event) => setNames(event.target.value)}
          placeholder={"Mỗi món một dòng\nBún bò (1 tô vừa)"}
          className="text-base"
        />
        <CopyPrompt prompt={buildFoodPrompt(names)} />
      </section>

      <AnswerField value={answer} onChange={setAnswer} result={result} />

      {foods.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-medium">3. Kiểm tra rồi lưu</h2>
          {foods.map((food, index) => (
            <PastedFoodCard
              key={`${food.fields.name}-${index}`}
              food={food}
              isNew={fresh.includes(food)}
            />
          ))}
          <Button
            className="h-12 text-base"
            disabled={isPending || fresh.length === 0}
            onClick={() =>
              run(
                () => createFoods({ foods: fresh.map(({ fields }) => fields), source: "ai" }),
                `Đã thêm ${fresh.length} món`,
                () => {
                  // Next keeps this page in memory, so it would open with the old text.
                  setNames("");
                  setAnswer("");
                  router.push("/foods");
                },
              )
            }
          >
            <Check aria-hidden className="size-5" />
            {fresh.length === 0 ? "Các món này đã có" : `Lưu ${fresh.length} món`}
          </Button>
        </section>
      ) : null}

      <Link
        href="/foods/manual"
        className="flex min-h-11 items-center justify-center text-sm font-medium text-primary"
      >
        Tự nhập từng chỉ số
      </Link>
    </div>
  );
}

function PastedFoodCard({ food, isNew }: { food: PastedFood; isNew: boolean }): ReactElement {
  const { fields, warnings } = food;
  const known = NUTRIENT_KEYS.filter((key) => fields.nutrients[key] !== undefined);
  const notes = isNew ? warnings : ["Tên này đã có nên sẽ bỏ qua", ...warnings];
  return (
    <article className="rounded-2xl border bg-card p-4" aria-label={fields.name}>
      <h3 className="font-medium">{fields.name}</h3>
      <p className="text-sm text-muted-foreground">
        {FOOD_CATEGORIES[fields.category]} · tính cho 1 {fields.unit}
        {fields.isAnimal ? " · đạm động vật" : ""}
      </p>
      <FoodNotes notes={notes} />
      <NutrientAmounts nutrients={fields.nutrients} />
      {known.length < NUTRIENT_KEYS.length ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Chưa rõ {NUTRIENT_KEYS.length - known.length} chỉ số khác
        </p>
      ) : null}
    </article>
  );
}
