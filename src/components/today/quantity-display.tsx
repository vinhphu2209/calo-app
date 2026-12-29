import type { ReactElement } from "react";

import { formatQuantity, MAX_QUANTITY } from "@/lib/domain";
import { cn } from "@/lib/utils";

import { type QuantityInput, readExpression, readQuantity } from "./quantity-input";

export type QuantityDisplayProps = {
  label: string;
  unit: string;
  input: QuantityInput;
  isActive: boolean;
  onSelect?: () => void;
};

/** A field that the calculator keypad types into. */
export function QuantityDisplay({
  label,
  unit,
  input,
  isActive,
  onSelect,
}: QuantityDisplayProps): ReactElement {
  const value = readQuantity(input);
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onSelect}
      className={cn(
        "min-w-0 flex-1 rounded-xl border-2 px-3 py-2 text-left",
        isActive ? "border-primary" : "border-transparent bg-muted",
      )}
    >
      <span className="block text-xs text-muted-foreground">{label}</span>
      <span className="block truncate text-2xl font-semibold tabular-nums">
        <span
          className={cn(isActive && input.isFresh && input.text !== "" && "rounded bg-primary/20")}
        >
          {input.text || "0"}
        </span>{" "}
        <span className="text-sm font-normal text-muted-foreground">{unit}</span>
      </span>
      <span className="block h-4 truncate text-xs text-muted-foreground tabular-nums">
        {value === null
          ? "Phép tính chưa đúng"
          : value > MAX_QUANTITY
            ? `Nhiều nhất ${formatQuantity(MAX_QUANTITY)}`
            : readExpression(input)
              ? `= ${formatQuantity(value)}`
              : ""}
      </span>
    </button>
  );
}
