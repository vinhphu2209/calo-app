"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

import { BackHeader } from "@/components/shared/back-header";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import {
  buildFillPrompt,
  type Food,
  type FoodFill,
  matchFills,
  missingNutrients,
  parsePastedFoods,
} from "@/lib/domain";
import { fillNutrients } from "@/server/actions/foods";

import { AnswerField, CopyPrompt, FoodNotes, NutrientAmounts } from "./ai-prompt";

/** An AI answers with fewer mistakes when it gets a few foods at a time. */
const CHOSEN_AT_FIRST = 8;

export type FillNutrientsScreenProps = {
  /** All foods in use, those eaten most often first. */
  foods: readonly Food[];
};

/** Fills in what is unknown about existing foods from the answer of an AI. */
export function FillNutrientsScreen({ foods }: FillNutrientsScreenProps): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const lacking = foods.filter((food) => missingNutrients(food).length > 0);
  const [chosen, setChosen] = useState<ReadonlySet<string> | null>(null);
  const [answer, setAnswer] = useState("");
  /** Foods of the answer that the user takes or leaves, instead of what the app proposes. */
  const [decided, setDecided] = useState<Readonly<Record<string, boolean>>>({});
  const selected = chosen ?? new Set(lacking.slice(0, CHOSEN_AT_FIRST).map(({ id }) => id));
  const asked = lacking.filter(({ id }) => selected.has(id));

  const result = parsePastedFoods(answer);
  const fills = matchFills(result.foods, foods);
  const isUsed = ({ food, added, isDoubtful }: FoodFill): boolean =>
    food !== null && Object.keys(added).length > 0 && (decided[food.id] ?? !isDoubtful);
  const items = fills
    .filter(isUsed)
    .flatMap(({ food, added }) => (food ? [{ id: food.id, nutrients: added }] : []));

  function toggle(id: string): void {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setChosen(next);
  }

  function save(): void {
    run(
      () => fillNutrients({ items }),
      `Đã bổ sung ${items.length} món`,
      () => {
        // Next keeps this page in memory, so it would open with the old text.
        setAnswer("");
        setChosen(null);
        setDecided({});
        router.push("/foods");
      },
    );
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <BackHeader title="Bổ sung chỉ số" href="/foods" />

      {lacking.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">Món nào cũng đủ chỉ số rồi.</p>
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-medium">1. Chọn món cần hỏi</h2>
          <p className="text-sm text-muted-foreground">
            Món hay ăn xếp trước. Hỏi khoảng 8 món một lần thì AI ít sai hơn.
          </p>
          <ul className="max-h-80 divide-y overflow-y-auto rounded-2xl border bg-card">
            {lacking.map((food) => (
              <li key={food.id}>
                <label className="flex min-h-12 items-center gap-3 px-4 py-2">
                  <input
                    type="checkbox"
                    checked={selected.has(food.id)}
                    onChange={() => toggle(food.id)}
                    className="size-5 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1 truncate">{food.name}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    thiếu {missingNutrients(food).length}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {asked.length > 0 ? <CopyPrompt prompt={buildFillPrompt(asked)} /> : null}
        </section>
      )}

      <AnswerField value={answer} onChange={setAnswer} result={result} />

      {fills.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-medium">3. Kiểm tra rồi lưu</h2>
          <p className="text-sm text-muted-foreground">
            Chỉ điền chỗ còn thiếu, số đã có giữ nguyên. Những ngày đã ghi các món này cũng được
            tính thêm.
          </p>
          {fills.map((fill, index) => (
            <FillCard
              key={`${fill.name}-${index}`}
              fill={fill}
              isUsed={isUsed(fill)}
              onUse={(isTaken) => {
                const id = fill.food?.id;
                if (id) setDecided({ ...decided, [id]: isTaken });
              }}
            />
          ))}
          <Button
            className="h-12 text-base"
            disabled={isPending || items.length === 0}
            onClick={save}
          >
            <Check aria-hidden className="size-5" />
            {items.length === 0 ? "Chưa chọn món nào" : `Bổ sung ${items.length} món`}
          </Button>
        </section>
      ) : null}
    </div>
  );
}

type FillCardProps = { fill: FoodFill; isUsed: boolean; onUse: (isUsed: boolean) => void };

function FillCard({ fill, isUsed, onUse }: FillCardProps): ReactElement {
  const { name, food, added, notes } = fill;
  const count = Object.keys(added).length;
  return (
    <article className="rounded-2xl border bg-card p-4" aria-label={name}>
      <h3 className="font-medium">{name}</h3>
      {food && count > 0 ? (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={isUsed}
            onChange={(event) => onUse(event.target.checked)}
            className="size-5 shrink-0 accent-primary"
          />
          Thêm {count} chỉ số cho 1 {food.unit}
        </label>
      ) : null}
      <FoodNotes notes={notes} />
      {count > 0 ? <NutrientAmounts nutrients={added} /> : null}
    </article>
  );
}
