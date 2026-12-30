type Amounts = { total: number; eaten: number };

/** The parts of a progress bar, in percent of its width. */
export type Progress = {
  /** The total in percent of the goal; it can be above 100. */
  percent: number;
  /** Where the goal is on the bar. Null while the total is not above it: then it is the end. */
  goal: number | null;
  eaten: number;
  planned: number;
  /** Too much, eaten or planned. */
  over: number;
};

export type ProgressGoal = {
  target: number;
  /** The most that is allowed, when it can be below the target. */
  max?: number | null | undefined;
  /** The total is above its range. */
  isHigh?: boolean;
};

/** Splits a bar that stands for the goal or, above the goal, for the total. */
export function progressOf(
  { total, eaten }: Amounts,
  { target, max = null, isHigh = false }: ProgressGoal,
): Progress {
  const scale = Math.max(total, target);
  if (scale <= 0) return { percent: 0, goal: null, eaten: 0, planned: 0, over: 0 };

  const share = (value: number) => (value / scale) * 100;
  const allowed = isHigh ? Math.min(total, target, max ?? target) : total;
  const eatenAllowed = Math.min(eaten, allowed);
  return {
    percent: target > 0 ? (total / target) * 100 : 100,
    goal: total > target ? share(target) : null,
    eaten: share(eatenAllowed),
    planned: share(allowed - eatenAllowed),
    over: share(total - allowed),
  };
}

/** What is planned but not eaten yet. */
export function plannedOf({ total, eaten }: Amounts): number {
  return total - eaten;
}
