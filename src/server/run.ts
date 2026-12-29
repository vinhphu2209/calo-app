import { revalidatePath } from "next/cache";
import type { z } from "zod";

import type { ActionResult } from "@/lib/domain";

import { fail } from "./errors";
import { getSession, type SessionClient } from "./session";

import "server-only";

/** What every write does: check the input, check the session, write, and refresh the pages. */
export async function runAction<S extends z.ZodType, T = null>(
  schema: S,
  input: unknown,
  write: (supabase: SessionClient, data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("invalid_input");
  const session = await getSession();
  if (session === null) return fail("unauthenticated");
  const result = await write(session.supabase, parsed.data);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
