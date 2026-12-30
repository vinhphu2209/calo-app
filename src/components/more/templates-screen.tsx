"use client";

import { Trash2 } from "lucide-react";
import type { ReactElement } from "react";

import { BackHeader } from "@/components/shared/back-header";
import { showUndo } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { type Food, formatQuantity, type Template } from "@/lib/domain";
import { deleteTemplate, saveTemplate } from "@/server/actions/day";

export type TemplatesScreenProps = { templates: readonly Template[]; foods: readonly Food[] };

export function TemplatesScreen({ templates, foods }: TemplatesScreenProps): ReactElement {
  const { isPending, run } = useAction();
  const byId = new Map(foods.map((food) => [food.id, food]));
  function remove({ id, name, items }: Template): void {
    run(
      () => deleteTemplate(id),
      null,
      () =>
        showUndo(`Đã xóa mẫu ${name}`, () =>
          run(() => saveTemplate({ name, items }), "Đã khôi phục"),
        ),
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <BackHeader title="Mẫu ngày" href="/more" />
      {templates.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          Chưa có mẫu nào. Ở màn Hôm nay, mở menu của ngày rồi chọn lưu thành mẫu.
        </p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {templates.map((template) => (
            <li key={template.id} className="flex items-start gap-3 py-3 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <h2 className="font-medium">{template.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {template.items
                    .map(({ foodId, quantity }) => {
                      const food = byId.get(foodId);
                      return food ? `${food.name} ${formatQuantity(quantity)} ${food.unit}` : null;
                    })
                    .filter((text) => text !== null)
                    .join(" · ")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground"
                aria-label={`Xóa mẫu ${template.name}`}
                disabled={isPending}
                onClick={() => remove(template)}
              >
                <Trash2 aria-hidden className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
