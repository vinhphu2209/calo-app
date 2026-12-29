"use client";

import { Check, ClipboardCopy, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { toast } from "sonner";

import { BackHeader } from "@/components/shared/back-header";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import {
  buildFoodPrompt,
  FOOD_CATEGORIES,
  formatAmount,
  NUTRIENT_KEYS,
  NUTRIENTS,
  parsePastedFoods,
  type PastedFood,
} from "@/lib/domain";
import { createFoods } from "@/server/actions/foods";

/** Adds foods from the answer of any AI chat (ADR-0004). */
export function NewFoodsScreen({ existingNames }: { existingNames: string[] }): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [names, setNames] = useState("");
  const [answer, setAnswer] = useState("");
  const { foods, problems } = parsePastedFoods(answer);
  const taken = new Set(existingNames);
  const fresh = foods.filter(
    ({ fields }, index) =>
      !taken.has(fields.name) &&
      foods.findIndex((other) => other.fields.name === fields.name) === index,
  );

  async function copyPrompt(): Promise<void> {
    try {
      await navigator.clipboard.writeText(buildFoodPrompt(names));
      toast.success("Đã chép prompt, bạn dán vào AI nhé");
    } catch {
      toast.error("Không chép được. Bạn mở phần xem prompt rồi chép tay nhé.");
    }
  }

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
        <Button className="h-12 text-base" onClick={copyPrompt}>
          <ClipboardCopy aria-hidden className="size-5" />
          Chép prompt cho AI
        </Button>
        <details className="text-sm text-muted-foreground">
          <summary className="flex min-h-11 items-center">Xem prompt</summary>
          <pre className="max-h-60 overflow-auto rounded-xl bg-muted p-3 text-xs whitespace-pre-wrap select-text">
            {buildFoodPrompt(names)}
          </pre>
        </details>
      </section>

      <section className="flex flex-col gap-2">
        <Label htmlFor="answer" className="text-base">
          2. Dán câu trả lời của AI
        </Label>
        <Textarea
          id="answer"
          rows={5}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Tên | Nhóm | Đơn vị | …"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="max-h-60 font-mono text-base"
        />
        {problems.map(({ line, message }) => (
          <p key={line} role="alert" className="text-sm text-destructive">
            Dòng {line}: {message}
          </p>
        ))}
        {answer.trim() !== "" && foods.length === 0 && problems.length === 0 ? (
          <p role="alert" className="text-sm text-destructive">
            Chưa thấy dòng nào có dấu | để đọc.
          </p>
        ) : null}
      </section>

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
      {notes.map((note) => (
        <p
          key={note}
          className="mt-2 flex gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {note}
        </p>
      ))}
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        {known.map((key) => (
          <div key={key} className="flex justify-between gap-2">
            <dt className="truncate text-muted-foreground">{NUTRIENTS[key].label}</dt>
            <dd>
              {formatAmount(fields.nutrients[key] ?? 0)} {NUTRIENTS[key].unit}
            </dd>
          </div>
        ))}
      </dl>
      {known.length < NUTRIENT_KEYS.length ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Chưa rõ {NUTRIENT_KEYS.length - known.length} chỉ số khác
        </p>
      ) : null}
    </article>
  );
}
