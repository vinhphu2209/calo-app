import { roundQuantity } from "../nutrition";

/** A part of a food on a day (ADR-0002). Planned while `eatenAt` is null. */
export type Portion = { quantity: number; expression: string | null; eatenAt: string | null };

export type PortionSums = { total: number; eaten: number; left: number };

export function sumPortions(portions: readonly Portion[]): PortionSums {
  const add = (list: readonly Portion[]) =>
    roundQuantity(list.reduce((sum, portion) => sum + portion.quantity, 0));
  const total = add(portions);
  const eaten = add(portions.filter((portion) => portion.eatenAt !== null));
  return { total, eaten, left: roundQuantity(total - eaten) };
}

const eatenOf = (portions: readonly Portion[]) =>
  portions
    .filter((portion) => portion.eatenAt !== null)
    .toSorted((a, b) => Date.parse(a.eatenAt ?? "") - Date.parse(b.eatenAt ?? ""));

const planned = (quantity: number): Portion[] =>
  quantity > 0 ? [{ quantity: roundQuantity(quantity), expression: null, eatenAt: null }] : [];

/** Takes away from the latest portions first. */
function trimTo(eaten: readonly Portion[], limit: number): Portion[] {
  const kept: Portion[] = [];
  let room = limit;
  for (const portion of eaten) {
    const quantity = roundQuantity(Math.min(portion.quantity, room));
    if (quantity <= 0) break;
    kept.push(quantity === portion.quantity ? portion : { ...portion, quantity, expression: null });
    room = roundQuantity(room - quantity);
  }
  return kept;
}

/**
 * Changes how much of the food the day has. What is planned takes the difference. When everything
 * is eaten already, the change is a correction, so everything stays eaten.
 */
export function setTotal(
  portions: readonly Portion[],
  total: number,
  expression: string | null = null,
): Portion[] {
  const next = roundQuantity(total);
  if (next <= 0) return [];
  const sums = sumPortions(portions);
  const eaten = eatenOf(portions);
  const last = eaten.at(-1);
  if (eaten.length === 0 || !last) return [{ quantity: next, expression, eatenAt: null }];

  let result: Portion[];
  if (next < sums.eaten) {
    result = trimTo(eaten, next);
  } else if (sums.left === 0) {
    const quantity = roundQuantity(last.quantity + next - sums.eaten);
    result = [
      ...eaten.slice(0, -1),
      quantity === last.quantity ? last : { ...last, quantity, expression: null },
    ];
  } else {
    result = [...eaten, ...planned(next - sums.eaten)];
  }
  const [only] = result;
  return result.length === 1 && only ? [{ ...only, expression }] : result;
}

/** Changes how much is eaten. Eating more than there is raises the total. */
export function setEaten(portions: readonly Portion[], eaten: number, now: string): Portion[] {
  const next = roundQuantity(Math.max(0, eaten));
  const sums = sumPortions(portions);
  if (next === sums.eaten) return [...portions];
  // Eaten in one go: the portion stays as it was typed.
  const [only] = portions;
  if (portions.length === 1 && only && next === sums.total) return [{ ...only, eatenAt: now }];
  if (portions.length === 1 && only && next === 0) return [{ ...only, eatenAt: null }];

  const before = eatenOf(portions);
  const after =
    next < sums.eaten
      ? trimTo(before, next)
      : [...before, { quantity: roundQuantity(next - sums.eaten), expression: null, eatenAt: now }];
  return [...after, ...planned(sums.total - next)];
}

/** Eats a share of what is left, such as a half: how much that adds, and what is eaten then. */
export function eatMore(
  { eaten, left }: PortionSums,
  share: number,
): { added: number; eaten: number } {
  const added = roundQuantity(left * share);
  return { added, eaten: roundQuantity(eaten + added) };
}

export type PortionEdit = {
  /** Null while the user has not typed it. */
  total: number | null;
  /** The calculation behind the total. */
  expression: string | null;
  eaten: number | null;
  /** When the two do not fit together, the one typed last wins. */
  last: "total" | "eaten";
};

/** What a food becomes when its total, what is eaten of it, or both are typed. */
export function editPortions(
  portions: readonly Portion[],
  { total, expression, eaten, last }: PortionEdit,
  now: string,
): Portion[] {
  const isNewTotal = total !== null && roundQuantity(total) !== sumPortions(portions).total;
  const next = isNewTotal ? setTotal(portions, total, expression) : [...portions];
  if (eaten === null) return next;
  const limit = last === "total" ? sumPortions(next).total : Infinity;
  return setEaten(next, Math.min(eaten, limit), now);
}

/** Adds to what the day has. */
export function addPortion(portions: readonly Portion[], portion: Portion): Portion[] {
  if (portion.eatenAt !== null) return [...portions, portion];
  const { left } = sumPortions(portions);
  const rest = portions.filter((other) => other.eatenAt !== null);
  return left === 0 ? [...rest, portion] : [...rest, ...planned(left + portion.quantity)];
}
