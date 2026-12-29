import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { env } from "@/env";
import type { Database } from "@/lib/db.types";

import { sessionCookieOptions } from "./cookie-options";

import "server-only";

/** Supabase client acting as the signed-in user: row level security applies to every query. */
export async function createClient(): Promise<SupabaseClient<Database, "calo">> {
  const cookieStore = await cookies();
  return createServerClient<Database, "calo">(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      // Hosted projects are shared with another app (ADR-0003).
      db: { schema: "calo" },
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies; src/proxy.ts has already refreshed the session.
          }
        },
      },
    },
  );
}
