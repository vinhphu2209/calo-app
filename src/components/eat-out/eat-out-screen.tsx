"use client";

import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

import { AnswerField, CopyPrompt, FoodNotes, NutrientAmounts } from "@/components/foods/ai-prompt";
import { BackHeader } from "@/components/shared/back-header";
import { dayHref } from "@/components/shared/day-href";
import { NumberField } from "@/components/shared/number-field";
import { readNumberField } from "@/components/shared/number-text";
import { Segments } from "@/components/shared/segments";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import {
  buildMealPrompt,
  type DayKey,
  freeNames,
  parsePastedMeal,
  type PastedFood,
  quickMeal,
  type SaveMealInput,
  shortDate,
  weekdayName,
} from "@/lib/domain";
import { saveMeal } from "@/server/actions/meals";

import { MealPhoto } from "./meal-photo";
import { SaveMealBar } from "./save-meal-bar";

const WAYS = [
  { key: "ai", label: "Ảnh + AI" },
  { key: "quick", label: "Nhập nhanh" },
] as const;

export type EatOutScreenProps = { day: DayKey; today: DayKey; existingNames: string[] };

type Meal = Pick<SaveMealInput, "foods" | "source" | "isEaten" | "isReusable">;
type FormProps = {
  day: DayKey;
  existingNames: string[];
  isPending: boolean;
  onSave: (meal: Meal) => void;
};

/** Logs a meal that nobody weighed: an estimate goes straight to the day. */
export function EatOutScreen({ day, today, existingNames }: EatOutScreenProps): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [way, setWay] = useState<(typeof WAYS)[number]["key"]>("ai");
  // Next keeps this page in memory, so a new key empties the forms after saving.
  const [formKey, setFormKey] = useState(0);
  const back = dayHref(day, today);

  function save(meal: Meal): void {
    const [only] = meal.foods;
    const what = meal.foods.length === 1 && only ? only.name : `${meal.foods.length} món`;
    run(
      () => saveMeal({ ...meal, day }),
      `Đã thêm ${what}`,
      () => {
        setFormKey((key) => key + 1);
        router.push(back);
      },
    );
  }

  const Form = way === "ai" ? AiForm : QuickForm;
  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <div>
        <BackHeader title="Ăn ngoài" href={back} />
        <p className="text-sm text-muted-foreground">
          Ghi vào {day === today ? "hôm nay" : `${weekdayName(day)}, ${shortDate(day)}`}. Số liệu là
          ước tính.
        </p>
      </div>
      <Segments label="Cách ghi" options={WAYS} value={way} onChange={setWay} />
      <Form
        key={`${way}-${formKey}`}
        day={day}
        existingNames={existingNames}
        isPending={isPending}
        onSave={save}
      />
    </div>
  );
}

function AiForm({ day, existingNames, isPending, onSave }: FormProps): ReactElement {
  const [note, setNote] = useState("");
  const [answer, setAnswer] = useState("");
  const [isReusable, setIsReusable] = useState(false);
  const prompt = buildMealPrompt(note);
  const result = parsePastedMeal(answer);
  const names = freeNames(
    result.foods.map(({ fields }) => fields.name),
    existingNames,
    day,
  );
  const dishes = result.foods.map((dish, index) => ({
    ...dish,
    fields: { ...dish.fields, name: names[index] ?? dish.fields.name },
  }));

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">1. Gửi ảnh bữa ăn cho AI</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="meal-note">Ghi chú cho AI (không bắt buộc)</Label>
          <Textarea
            id="meal-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Cơm tấm sườn bì chả, chừa lại nửa cơm"
            className="text-base"
          />
        </div>
        <MealPhoto prompt={prompt} />
        <CopyPrompt prompt={prompt} isSecondary />
      </section>

      <AnswerField value={answer} onChange={setAnswer} result={result} />

      {dishes.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-medium">3. Kiểm tra rồi lưu</h2>
          {dishes.map((dish) => (
            <DishCard key={dish.fields.name} dish={dish} />
          ))}
          <SaveMealBar
            isReusable={isReusable}
            onReusable={setIsReusable}
            isDisabled={isPending}
            onSave={(isEaten) =>
              onSave({
                foods: dishes.map(({ fields }) => fields),
                source: "ai",
                isEaten,
                isReusable,
              })
            }
          />
        </section>
      ) : null}
    </>
  );
}

function DishCard({ dish }: { dish: PastedFood }): ReactElement {
  const { fields, warnings } = dish;
  return (
    <article className="rounded-2xl border bg-card p-4" aria-label={fields.name}>
      <h3 className="font-medium">{fields.name}</h3>
      <p className="text-sm text-muted-foreground">
        1 {fields.unit}
        {fields.isAnimal ? " · đạm động vật" : ""}
      </p>
      <FoodNotes notes={warnings} />
      <NutrientAmounts nutrients={fields.nutrients} />
    </article>
  );
}

function QuickForm({ day, existingNames, isPending, onSave }: FormProps): ReactElement {
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [price, setPrice] = useState("");
  const [isAnimal, setIsAnimal] = useState(false);
  const [isReusable, setIsReusable] = useState(false);
  const typed = quickMeal({
    name,
    kcal: readNumberField(kcal),
    protein: readNumberField(protein),
    price: readNumberField(price, { isWhole: true }),
    isAnimal,
  });
  const free = typed ? (freeNames([typed.name], existingNames, day)[0] ?? typed.name) : null;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="meal-name">Tên món</Label>
        <Input
          id="meal-name"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          placeholder="Bún bò"
          className="h-12 text-base"
        />
        {typed && free !== typed.name ? (
          <p className="text-sm text-muted-foreground">Tên này đã có, app sẽ lưu là {free}.</p>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Calo" unit="kcal" value={kcal} onChange={setKcal} />
        <NumberField
          label="Đạm"
          unit="g"
          value={protein}
          placeholder="Chưa rõ"
          onChange={setProtein}
        />
        <NumberField label="Giá" unit="đ" value={price} placeholder="Chưa rõ" onChange={setPrice} />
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
      <p className="text-sm text-muted-foreground">
        Để trống là chưa rõ, app không tính là 0. Tổng các chất đó của ngày sẽ ghi là còn thiếu.
      </p>
      <SaveMealBar
        isReusable={isReusable}
        onReusable={setIsReusable}
        isDisabled={isPending || typed === null}
        onSave={(isEaten) => {
          if (typed === null || free === null) return;
          onSave({ foods: [{ ...typed, name: free }], source: "manual", isEaten, isReusable });
        }}
      />
    </section>
  );
}
