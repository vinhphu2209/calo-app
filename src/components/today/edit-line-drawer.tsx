"use client";

import { type ReactElement, useState } from "react";

import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { type DayLine, type Portion, setEaten, setTotal } from "@/lib/domain";

import { CalculatorKeypad } from "./calculator-keypad";
import { FoodFacts } from "./food-facts";
import { QuantityDisplay } from "./quantity-display";
import {
  pressBackspace,
  pressKey,
  type QuantityInput,
  quantityInput,
  readExpression,
  readQuantity,
} from "./quantity-input";

export type EditLineDrawerProps = {
  line: DayLine | null;
  /** The time to store for what is eaten. */
  getEatenTime: () => string;
  onSave: (foodId: string, portions: Portion[]) => void;
  onClose: () => void;
};

export function EditLineDrawer({
  line,
  getEatenTime,
  onSave,
  onClose,
}: EditLineDrawerProps): ReactElement {
  return (
    <Drawer open={line !== null} onOpenChange={(open) => !open && onClose()} showSwipeHandle>
      <DrawerContent>
        {line ? (
          <EditLineForm
            key={line.food.id}
            line={line}
            getEatenTime={getEatenTime}
            onSave={(portions) => {
              onSave(line.food.id, portions);
              onClose();
            }}
          />
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}

type EditLineFormProps = {
  line: DayLine;
  getEatenTime: () => string;
  onSave: (portions: Portion[]) => void;
};

function EditLineForm({ line, getEatenTime, onSave }: EditLineFormProps): ReactElement {
  const { food, portions, sums } = line;
  const [field, setField] = useState<"total" | "eaten">("total");
  const [total, setTotalInput] = useState(() => quantityInput(sums.total));
  const [eaten, setEatenInput] = useState(() => quantityInput(sums.eaten));

  const change = (update: (input: QuantityInput) => QuantityInput) =>
    field === "total" ? setTotalInput(update) : setEatenInput(update);
  const newTotal = readQuantity(total);
  const newEaten = readQuantity(eaten);

  function save(): void {
    if (newTotal === null || newEaten === null) return;
    let next: Portion[] = portions;
    if (newTotal !== sums.total) next = setTotal(next, newTotal, readExpression(total));
    // Only what the user typed: changing the total can change what is eaten by itself.
    if (newEaten !== sums.eaten && next.length > 0) next = setEaten(next, newEaten, getEatenTime());
    onSave(next);
  }

  return (
    <>
      <DrawerHeader>
        <DrawerTitle className="text-lg">{food.name}</DrawerTitle>
      </DrawerHeader>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex gap-2">
          <QuantityDisplay
            label="Cả ngày"
            unit={food.unit}
            input={total}
            isActive={field === "total"}
            onSelect={() => setField("total")}
          />
          <QuantityDisplay
            label="Đã ăn"
            unit={food.unit}
            input={eaten}
            isActive={field === "eaten"}
            onSelect={() => setField("eaten")}
          />
        </div>
        <FoodFacts food={food} quantity={Math.max(newTotal ?? 0, newEaten ?? 0)} />
        <CalculatorKeypad
          onKey={(key) => change((input) => pressKey(input, key))}
          onBackspace={() => change(pressBackspace)}
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-12 px-5 text-base text-destructive"
            onClick={() => onSave([])}
          >
            Xóa
          </Button>
          <Button
            className="h-12 flex-1 text-base"
            disabled={newTotal === null || newEaten === null || newTotal < 0 || newEaten < 0}
            onClick={save}
          >
            Lưu
          </Button>
        </div>
      </div>
    </>
  );
}
