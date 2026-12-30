import type { DayKey } from "@/lib/domain";

/** The Today screen of a day. Only the address without a day can be opened offline at any time. */
export const dayHref = (day: DayKey, today: DayKey) =>
  day === today ? ("/" as const) : (`/?day=${day}` as const);
