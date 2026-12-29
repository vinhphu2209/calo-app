import { type DayKey, dayKeyOf, DayKeySchema } from "@/lib/domain";

import "server-only";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** `?day=2026-12-29`, or today in Vietnam when it is missing or invalid. */
export async function dayParam(searchParams: SearchParams): Promise<DayKey> {
  const parsed = DayKeySchema.safeParse((await searchParams).day);
  return parsed.success ? parsed.data : dayKeyOf(new Date());
}
