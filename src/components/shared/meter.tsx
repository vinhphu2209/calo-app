import type { ReactElement } from "react";

import type { RangeStatus } from "@/lib/domain";
import { cn } from "@/lib/utils";

export type MeterProps = {
  label: string;
  /** What the full bar stands for. */
  target: number;
  total: number;
  /** The part of the total that is eaten; the rest is drawn lighter. */
  eaten?: number | undefined;
  status?: RangeStatus | null;
  className?: string;
};

const COLORS: Record<RangeStatus, string> = {
  low: "bg-amber-500",
  ok: "bg-emerald-600",
  high: "bg-red-600",
};

/** Progress bar. The numbers next to it carry the same information as text. */
export function Meter({
  label,
  target,
  total,
  eaten = total,
  status = null,
  className,
}: MeterProps): ReactElement {
  const percent = (value: number) =>
    target > 0 ? Math.min(100, Math.max(0, (value / target) * 100)) : 0;
  const color = status ? COLORS[status] : "bg-foreground/60";
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent(total))}
      className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("absolute inset-y-0 left-0 rounded-full opacity-35", color)}
        style={{ width: `${percent(total)}%` }}
      />
      <div
        className={cn("absolute inset-y-0 left-0 rounded-full", color)}
        style={{ width: `${percent(eaten)}%` }}
      />
    </div>
  );
}
