import type { ErrorCode } from "./errors";

/** What every server action returns. Expected failures are values, not exceptions. */
export type ActionResult<T = null> =
  { ok: true; data: T } | { ok: false; error: { code: ErrorCode } };
