"use server";

import { redirect } from "next/navigation";

import { type ActionResult, SignInSchema } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";

import "server-only";

export async function signIn(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = SignInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { ok: false, error: { code: "invalid_input" } };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const isWrong = error.code === "invalid_credentials";
    return { ok: false, error: { code: isWrong ? "invalid_credentials" : "unexpected" } };
  }
  redirect("/");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
