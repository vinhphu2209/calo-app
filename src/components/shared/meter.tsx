import type { ReactElement } from "react";

import { progressOf, type RangeStatus } from "@/lib/domain";
import { cn } from "@/lib/utils";

export type MeterProps = {
  label: string;
  /** What the full bar stands for, until the total is above it. */
  target: number;
  /** The most that is allowed, when it can be below the target. */
  max?: number | null | undefined;
  total: number;
  /** The part of the total that is eaten; the rest is planned and drawn lighter. */
  eaten?: number | undefined;
  status?: RangeStatus | null;
  /** Writes "Mục tiêu" under the mark of the target. */
  hasTargetLabel?: boolean;
  className?: string;
};

export type MeterTone = { eaten: string; planned: string };

/** Only the part above the target is red, so "high" starts like "ok". */
const TONES: Record<RangeStatus, MeterTone> = {
  low: { eaten: "bg-amber-500", planned: "bg-amber-500/45" },
  ok: { eaten: "bg-emerald-600", planned: "bg-emerald-600/45" },
  high: { eaten: "bg-emerald-600", planned: "bg-emerald-600/45" },
};
const UNKNOWN: MeterTone = { eaten: "bg-foreground/60", planned: "bg-foreground/30" };

/** The colours of the bar, for a legend next to it. */
export function meterTone(status: RangeStatus | null): MeterTone {
  return status ? TONES[status] : UNKNOWN;
}

/** Progress bar. The numbers next to it carry the same information as text. */
export function Meter({
  label,
  target,
  max,
  total,
  eaten = total,
  status = null,
  hasTargetLabel = false,
  className,
}: MeterProps): ReactElement {
  const progress = progressOf({ total, eaten }, { target, max, isHigh: status === "high" });
  const tone = meterTone(status);
  return (
    <>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.round(progress.percent))}
        className={cn(
          "relative flex h-1.5 w-full overflow-hidden rounded-full bg-muted",
          className,
        )}
      >
        <div className={tone.eaten} style={{ width: `${progress.eaten}%` }} />
        <div className={tone.planned} style={{ width: `${progress.planned}%` }} />
        <div className="bg-red-600" style={{ width: `${progress.over}%` }} />
        {progress.goal !== null ? (
          <div
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground"
            style={{ left: `${progress.goal}%` }}
          />
        ) : null}
      </div>
      {hasTargetLabel && progress.goal !== null ? (
        <p aria-hidden className="relative mt-1 h-4 text-xs text-muted-foreground">
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap"
            // Half of its width from both ends, so the label stays inside the card.
            style={{ left: `clamp(1.75rem, ${progress.goal}%, 100% - 1.75rem)` }}
          >
            Mục tiêu
          </span>
        </p>
      ) : null}
    </>
  );
}
