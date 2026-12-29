"use client";

import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

import { BackHeader } from "@/components/shared/back-header";
import { useAction } from "@/hooks/use-action";
import { createFoods } from "@/server/actions/foods";

import { FoodForm } from "./food-form";

export function ManualFoodScreen(): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  // Next keeps this page in memory, so a new key empties the form after saving.
  const [formKey, setFormKey] = useState(0);
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <BackHeader title="Tự nhập món" href="/foods/new" />
      <FoodForm
        key={formKey}
        initial={null}
        isPending={isPending}
        onSubmit={(fields) =>
          run(
            () => createFoods({ foods: [fields], source: "manual" }),
            `Đã thêm ${fields.name}`,
            () => {
              setFormKey((key) => key + 1);
              router.push("/foods");
            },
          )
        }
      />
    </div>
  );
}
