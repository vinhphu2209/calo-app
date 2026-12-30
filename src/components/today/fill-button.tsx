import type { ReactElement } from "react";

export type FillButtonProps = { label: string; amount: string; onClick: () => void };

/** Fills in a quantity above the keypad. */
export function FillButton({ label, amount, onClick }: FillButtonProps): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 flex-1 rounded-xl border px-2 text-sm tabular-nums active:bg-muted"
    >
      {label}: <span className="font-medium">{amount}</span>
    </button>
  );
}
