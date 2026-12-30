"use client";

import { Plus, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

import { BackHeader } from "@/components/shared/back-header";
import { selectAllOnFocus } from "@/components/shared/input-caret";
import { readNumberField, toNumberField } from "@/components/shared/number-text";
import { totalText } from "@/components/shared/total-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAction } from "@/hooks/use-action";
import {
  countItems,
  type Food,
  formatNumber,
  QuantitySchema,
  searchFoods,
  sumDay,
  type Template,
} from "@/lib/domain";
import { updateTemplate } from "@/server/actions/templates";

export type EditTemplateScreenProps = { template: Template; foods: readonly Food[] };

type Row = { food: Food; text: string };

/** More results than this are easier to narrow down than to scroll. */
const MAX_FOUND = 6;

export function EditTemplateScreen({ template, foods }: EditTemplateScreenProps): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [name, setName] = useState(template.name);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<readonly Row[]>(() =>
    template.items.flatMap(({ foodId, quantity }) => {
      const food = foods.find(({ id }) => id === foodId);
      return food ? [{ food, text: toNumberField(quantity) }] : [];
    }),
  );

  const items = rows.flatMap(({ food, text }) => {
    const quantity = QuantitySchema.safeParse(readNumberField(text));
    return quantity.success ? [{ foodId: food.id, quantity: quantity.data }] : [];
  });
  const isValid = name.trim() !== "" && rows.length > 0 && items.length === rows.length;
  const { kcal, protein } = sumDay(countItems(items, foods)).nutrients;

  const used = new Set(rows.map(({ food }) => food.id));
  const found =
    query.trim() === ""
      ? []
      : searchFoods(
          foods.filter((food) => !food.isArchived && !used.has(food.id)),
          query,
        );

  function save(): void {
    run(
      () => updateTemplate({ id: template.id, name: name.trim(), items }),
      "Đã lưu mẫu",
      () => router.push("/more/templates"),
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 py-4">
      <BackHeader title="Sửa mẫu ngày" href="/more/templates" />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="template-name">Tên mẫu</Label>
        <Input
          id="template-name"
          value={name}
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
          className="h-12 text-base"
        />
      </div>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between px-1 text-sm tabular-nums">
          <h2 className="font-medium text-muted-foreground">{rows.length} món</h2>
          <p data-testid="template-total">
            {totalText(kcal.total, kcal.missing.length > 0, formatNumber)} kcal ·{" "}
            {totalText(protein.total, protein.missing.length > 0, formatNumber)} g đạm
          </p>
        </div>
        {rows.length === 0 ? (
          <p className="rounded-2xl border px-4 py-6 text-center text-sm text-muted-foreground">
            Mẫu cần ít nhất một món.
          </p>
        ) : (
          <ul aria-label="Các món trong mẫu" className="divide-y rounded-2xl border bg-card">
            {rows.map(({ food, text }) => (
              <li key={food.id} className="flex min-h-14 items-center gap-2 py-1.5 pr-1 pl-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{food.name}</span>
                  {food.isArchived ? (
                    <span className="block text-sm text-muted-foreground">
                      Món đang ẩn, sẽ không được lấy ra
                    </span>
                  ) : null}
                </span>
                <Input
                  aria-label={`Khối lượng ${food.name}`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={text}
                  aria-invalid={!QuantitySchema.safeParse(readNumberField(text)).success}
                  onFocus={selectAllOnFocus}
                  onChange={(event) =>
                    setRows(
                      rows.map((row) =>
                        row.food.id === food.id ? { food, text: event.target.value } : row,
                      ),
                    )
                  }
                  className="h-11 w-20 text-right text-base tabular-nums"
                />
                <span className="w-12 truncate text-sm text-muted-foreground">{food.unit}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 text-muted-foreground"
                  aria-label={`Bỏ ${food.name}`}
                  onClick={() => setRows(rows.filter((row) => row.food.id !== food.id))}
                >
                  <Trash2 aria-hidden className="size-5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <div className="relative">
          <Search
            aria-hidden
            className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Tìm món để thêm"
            placeholder="Tìm món để thêm"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-12 pl-10 text-base"
          />
        </div>
        {found.length > 0 ? (
          <ul className="divide-y rounded-2xl border bg-card">
            {found.slice(0, MAX_FOUND).map((food) => (
              <li key={food.id}>
                <button
                  type="button"
                  aria-label={`Thêm ${food.name}`}
                  onClick={() => {
                    setRows([...rows, { food, text: "1" }]);
                    setQuery("");
                  }}
                  className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left active:bg-muted"
                >
                  <Plus aria-hidden className="size-5 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{food.name}</span>
                  <span className="text-sm text-muted-foreground">{food.unit}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : query.trim() !== "" ? (
          <p className="px-1 text-sm text-muted-foreground">Không có món này, hoặc mẫu đã có.</p>
        ) : null}
      </section>

      <Button className="h-12 text-base" disabled={isPending || !isValid} onClick={save}>
        Lưu
      </Button>
    </div>
  );
}
