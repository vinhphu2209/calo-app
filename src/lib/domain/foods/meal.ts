import { z } from "zod";

import { type DayKey, DayKeySchema, shortDate } from "../time";
import { buildAnswerFormat, parsePastedFoods, type PasteResult } from "./paste";
import { type FoodFields, FoodFieldsSchema, MAX_NAME_LENGTH } from "./schema";
import { foldText } from "./search";

/** The unit of a meal that is eaten out: nobody weighs it. */
const PORTION = "phần";

/** Units that measure an amount instead of counting dishes. */
const MEASURES = /^(?:\d+\s*)?(?:lang|g|gr|gram|kg|ml|l)$/;

/** For any AI chat, together with a photo of the meal (ADR-0004). */
export function buildMealPrompt(note = ""): string {
  return [
    "Bạn là chuyên gia dinh dưỡng. Tôi ăn ngoài, hãy ước tính dinh dưỡng của bữa ăn trong ảnh gửi kèm.",
    ...(note.trim() === "" ? [] : [`Ghi chú của tôi: ${note.trim()}`]),
    "",
    ...buildAnswerFormat([
      `- Đơn vị: ${PORTION}, tô, dĩa, ly, cái… Không dùng lạng hay gam.`,
      "- Mọi chỉ số tính cho cả phần ăn của món đó trong ảnh, không phải cho 100 g. Nếu ghi chú nói tôi chỉ ăn một phần thì chỉ tính phần tôi ăn.",
      "- Ước lượng khẩu phần theo cỡ tô, dĩa, đũa muỗng trong ảnh và cách bán thường gặp ở Việt Nam.",
      "- Tính cả dầu mỡ khi nấu, nước chấm, nước sốt và topping vào món đi kèm.",
      "- Calo, đạm, carbs và chất béo luôn phải ước tính. Các chỉ số khác không biết chắc thì ghi ?, không ghi 0. Chỉ ghi 0 khi thật sự không có.",
    ]),
  ].join("\n");
}

/** Reads the answer of the AI. Each dish is one portion, so values per 100 g would be wrong. */
export function parsePastedMeal(text: string): PasteResult {
  const { foods, problems } = parsePastedFoods(text, PORTION);
  return {
    problems,
    foods: foods.map(({ fields, warnings }) => ({
      fields,
      warnings: MEASURES.test(foldText(fields.unit))
        ? [
            `AI tính cho 1 ${fields.unit}, không phải cả phần ăn. Bạn hỏi lại AI hoặc sửa khối lượng sau khi lưu.`,
            ...warnings,
          ]
        : warnings,
    })),
  };
}

export type QuickMeal = {
  name: string;
  /** Null when it was not typed. */
  kcal: number | null;
  protein: number | null;
  price: number | null;
  isAnimal: boolean;
};

/** A meal of which little is known, or null when it cannot be saved like this. */
export function quickMeal({ name, kcal, protein, price, isAnimal }: QuickMeal): FoodFields | null {
  if (kcal === null) return null;
  const parsed = FoodFieldsSchema.safeParse({
    name,
    category: "other",
    unit: PORTION,
    nutrients: { kcal, ...(protein !== null && { protein }) },
    isAnimal,
    price,
    dailyMax: null,
  });
  return parsed.success ? parsed.data : null;
}

/** Names are unique, but the same dish is another meal on another day: "Phở (30/12)". */
export function freeNames(
  names: readonly string[],
  taken: Iterable<string>,
  day: DayKey,
): string[] {
  const used = new Set(taken);
  return names.map((name) => {
    let free = name;
    for (let count = 1; used.has(free); count += 1) {
      const suffix = ` (${shortDate(day)}${count > 1 ? `, ${count}` : ""})`;
      free = name.slice(0, MAX_NAME_LENGTH - suffix.length).trimEnd() + suffix;
    }
    used.add(free);
    return free;
  });
}

export const SaveMealSchema = z.object({
  day: DayKeySchema,
  /** One portion of each is added to the day. */
  foods: z.array(FoodFieldsSchema).min(1).max(20),
  source: z.enum(["manual", "ai"]),
  isEaten: z.boolean(),
  /** Offered again on other days; otherwise the foods are only in the diary. */
  isReusable: z.boolean(),
});
export type SaveMealInput = z.input<typeof SaveMealSchema>;
