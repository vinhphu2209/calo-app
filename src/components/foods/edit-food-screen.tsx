"use client";

import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";

import { BackHeader } from "@/components/shared/back-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import type { Food } from "@/lib/domain";
import { deleteFood, setFoodArchived, updateFood } from "@/server/actions/foods";

import { FoodForm } from "./food-form";

export function EditFoodScreen({ food }: { food: Food }): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [isAsking, setIsAsking] = useState(false);
  const goBack = () => router.push("/foods");
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <BackHeader title="Sửa món" href="/foods" />
      <p className="text-sm text-muted-foreground">
        Sửa chỉ số ở đây sẽ đổi cả những ngày đã ghi món này.
      </p>
      <FoodForm
        key={JSON.stringify(food)}
        initial={food}
        isPending={isPending}
        onSubmit={(fields) => run(() => updateFood({ id: food.id, fields }), "Đã lưu", goBack)}
      />
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="h-12 text-base"
          disabled={isPending}
          onClick={() =>
            run(
              () => setFoodArchived({ id: food.id, isArchived: !food.isArchived }),
              food.isArchived ? "Đã hiện lại món" : "Đã ẩn món",
              goBack,
            )
          }
        >
          {food.isArchived ? "Hiện lại" : "Ẩn món"}
        </Button>
        <Button
          variant="outline"
          className="h-12 text-base text-destructive"
          disabled={isPending}
          onClick={() => setIsAsking(true)}
        >
          Xóa
        </Button>
      </div>
      <AlertDialog open={isAsking} onOpenChange={setIsAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa hẳn {food.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Món cũng bị gỡ khỏi các mẫu ngày và không lấy lại được. Nếu chỉ không muốn thấy nữa,
              bạn ẩn món là đủ.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-12 text-base">Giữ lại</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-12 text-base"
              onClick={() => {
                setIsAsking(false);
                run(() => deleteFood(food.id), "Đã xóa món", goBack);
              }}
            >
              Xóa hẳn
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
