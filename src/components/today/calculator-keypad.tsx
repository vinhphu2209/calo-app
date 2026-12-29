"use client";

import { Delete } from "lucide-react";
import type { ReactElement } from "react";

import { cn } from "@/lib/utils";

export type CalculatorKeypadProps = { onKey: (key: string) => void; onBackspace: () => void };

const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", ",", "0", "⌫", "+"];
const NAMES: Record<string, string> = {
  "÷": "Chia",
  "×": "Nhân",
  "-": "Trừ",
  "+": "Cộng",
  ",": "Dấu phẩy",
};

export function CalculatorKeypad({ onKey, onBackspace }: CalculatorKeypadProps): ReactElement {
  return (
    <div role="group" aria-label="Bàn phím số" className="grid grid-cols-4 gap-2">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          aria-label={key === "⌫" ? "Xóa một ký tự" : NAMES[key]}
          onClick={() => (key === "⌫" ? onBackspace() : onKey(key))}
          className={cn(
            "flex min-h-12 touch-manipulation items-center justify-center rounded-xl text-xl font-medium tabular-nums outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50",
            /[\d,]/.test(key)
              ? "bg-secondary active:bg-input"
              : "bg-primary/10 text-primary active:bg-primary/20",
          )}
        >
          {key === "⌫" ? <Delete aria-hidden className="size-5" /> : key}
        </button>
      ))}
    </div>
  );
}
