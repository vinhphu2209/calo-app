"use server";

import { type ActionResult, type UpdateTemplateInput, UpdateTemplateSchema } from "@/lib/domain";

import { fail, toErrorCode, toResult } from "../errors";
import { runAction } from "../run";

import "server-only";

/** Renames a template and replaces its foods. A name of another template is refused. */
export async function updateTemplate(input: UpdateTemplateInput): Promise<ActionResult> {
  return runAction(UpdateTemplateSchema, input, async (supabase, { id, name, items }) => {
    // The name first: when it is taken, the foods must not change, neither here nor there.
    const { data, error } = await supabase
      .from("templates")
      .update({ name })
      .eq("id", id)
      .select("id");
    if (error) return fail(toErrorCode(error));
    if (data.length === 0) return fail("not_found");
    // The function finds the template by its name, which now is this one.
    const { error: itemsError } = await supabase.rpc("fn_save_template", {
      p_name: name,
      p_items: items.map(({ foodId, quantity }) => ({ food_id: foodId, quantity })),
    });
    return toResult(itemsError);
  });
}
