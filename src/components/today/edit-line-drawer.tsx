"use client";

import { type ReactElement, useState } from "react";

import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import {
  budgetOf,
  type DayLine,
  type DayTotals,
  eatMore,
  editPortions,
  formatQuantity,
  type Portion,
  roundQuantity,
  sumPortions,
  type Targets,
} from "@/lib/domain";

import { BudgetHint } from "./budget-hint";
import { CalculatorKeypad } from "./calculator-keypad";
import { FillButton } from "./fill-button";
import { FoodFacts } from "./food-facts";
import { QuantityDisplay } from "./quantity-display";
import {
  isPossible,
  pressBackspace,
  pressKey,
  type QuantityInput,
  quantityInput,
  readExpression,
  readQuantity,
} from "./quantity-input";

export type EditLineDrawerProps = {
  line: DayLine | null;
  totals: DayTotals;
  targets: Targets | null;
  /** The time to store for what is eaten. */
  getEatenTime: () => string;
  onSave: (foodId: string, portions: Portion[]) => void;
  onClose: () => void;
};

export function EditLineDrawer({
  line,
  totals,
  targets,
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
            totals={totals}
            targets={targets}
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
  totals: DayTotals;
  targets: Targets | null;
  getEatenTime: () => string;
  onSave: (portions: Portion[]) => void;
};

type Field = "total" | "eaten";

const SHARES = [
  { share: 0.5, label: "Nửa còn lại" },
  { share: 1, label: "Hết còn lại" },
];

function EditLineForm({
  line,
  totals,
  targets,
  getEatenTime,
  onSave,
}: EditLineFormProps): ReactElement {
  const { food, portions, sums } = line;
  // A food that is partly eaten is opened to log the next part.
  const [field, setField] = useState<Field>(sums.eaten > 0 && sums.left > 0 ? "eaten" : "total");
  const [typed, setTyped] = useState<Partial<Record<Field, QuantityInput>>>({});
  const [last, setLast] = useState<Field>("total");

  const total = typed.total ? readQuantity(typed.total) : sums.total;
  const eaten = typed.eaten ? readQuantity(typed.eaten) : sums.eaten;
  const canSave = isPossible(total) && isPossible(eaten);
  const next = canSave
    ? editPortions(
        portions,
        {
          total: typed.total ? total : null,
          expression: typed.total ? readExpression(typed.total) : null,
          eaten: typed.eaten ? eaten : null,
          last,
        },
        getEatenTime(),
      )
    : portions;

  // Both fields show what will be saved, because changing one can change the other.
  const result = canSave ? sumPortions(next) : null;
  const shown = (key: Field): QuantityInput => {
    const input = typed[key];
    const isSaved = !result || (input && roundQuantity(readQuantity(input) ?? 0) === result[key]);
    return input && isSaved ? input : quantityInput((result ?? sums)[key]);
  };
  function change(update: (input: QuantityInput) => QuantityInput): void {
    setTyped({ ...typed, [field]: update(shown(field)) });
    setLast(field);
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
            input={shown("total")}
            isActive={field === "total"}
            onSelect={() => setField("total")}
          />
          <QuantityDisplay
            label="Đã ăn"
            unit={food.unit}
            input={shown("eaten")}
            isActive={field === "eaten"}
            onSelect={() => setField("eaten")}
          />
        </div>
        <FoodFacts food={food} quantity={result?.total ?? 0} />
        {targets ? (
          <BudgetHint
            budget={budgetOf(totals, targets, food, {
              current: sums.total,
              next: (result ?? sums).total,
            })}
            unit={food.unit}
            onFill={field === "total" ? (fill) => change(() => quantityInput(fill)) : undefined}
          />
        ) : null}
        {field === "eaten" && result && result.left > 0 ? (
          <div className="flex gap-2">
            {SHARES.map(({ share, label }) => {
              const more = eatMore(result, share);
              return (
                <FillButton
                  key={share}
                  label={label}
                  amount={`+${formatQuantity(more.added)} ${food.unit}`}
                  onClick={() => change(() => quantityInput(more.eaten))}
                />
              );
            })}
          </div>
        ) : null}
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
            disabled={!canSave}
            onClick={() => onSave(next)}
          >
            Lưu
          </Button>
        </div>
      </div>
    </>
  );
}
