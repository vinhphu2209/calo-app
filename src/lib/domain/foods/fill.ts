import {
  formatAmount,
  NUTRIENT_KEYS,
  type NutrientKey,
  NUTRIENTS,
  type Nutrients,
} from "../nutrition";
import { buildFoodPrompt, type PastedFood } from "./paste";
import type { Food } from "./schema";
import { foldText } from "./search";

export const missingNutrients = ({ nutrients }: Food): NutrientKey[] =>
  NUTRIENT_KEYS.filter((key) => nutrients[key] === undefined);

const describe = ({ name, unit, nutrients }: Food): string => {
  const known = (["kcal", "protein", "carbs", "fat"] as const)
    .filter((key) => nutrients[key] !== undefined)
    .map(
      (key) =>
        `${NUTRIENTS[key].label} ${formatAmount(nutrients[key] ?? 0)} ${NUTRIENTS[key].unit}`,
    );
  const hint = known.length > 0 ? ` (đã biết cho 1 ${unit}: ${known.join("; ")})` : "";
  return `- Tên: ${name}. Đơn vị: ${unit}${hint}`;
};

/** Asks an AI about foods that are in the list already. */
export function buildFillPrompt(foods: readonly Food[]): string {
  return [
    buildFoodPrompt(foods.map(describe).join("\n")),
    "- Cột Tên và cột Đơn vị chép y nguyên như danh sách trên, không thêm bớt, không đổi đơn vị.",
    "- Các chỉ số khác phải khớp với số đã biết của món.",
  ].join("\n");
}

export type FoodFill = {
  name: string;
  /** Null when the list has no such food. */
  food: Food | null;
  /** Only what the food lacked. */
  added: Nutrients;
  /** The calories are those of another food, so the rest is probably wrong too. */
  isDoubtful: boolean;
  /** Vietnamese hints for the preview. */
  notes: string[];
};

/** The same food in another state, such as raw and cooked, shows as very different calories. */
function compareCalories(food: Food, answer: Nutrients): string | null {
  const [mine, theirs] = [food.nutrients.kcal, answer.kcal];
  if (mine === undefined || theirs === undefined) return null;
  if (Math.abs(mine - theirs) <= Math.max(15, mine * 0.2)) return null;
  return `AI ghi ${formatAmount(theirs)} kcal, món của bạn ${formatAmount(mine)} kcal. Có thể là món khác, hoặc sống và chín.`;
}

/** Matches the answer of the AI to the foods. What a food already has is never changed. */
export function matchFills(pasted: readonly PastedFood[], foods: readonly Food[]): FoodFill[] {
  const seen = new Set<string>();
  return pasted.map(({ fields, warnings }) => {
    const { name, unit, nutrients } = fields;
    const sameText = foods.filter((food) => foldText(food.name) === foldText(name));
    // Names that differ only in diacritics are different foods.
    const food =
      foods.find((other) => other.name === name) ?? (sameText.length === 1 ? sameText[0] : null);
    if (!food)
      return { name, food: null, added: {}, isDoubtful: false, notes: ["Không có món tên này"] };

    const nothing = (note: string): FoodFill => ({
      name: food.name,
      food,
      added: {},
      isDoubtful: false,
      notes: [note],
    });
    if (seen.has(food.id)) return nothing("Món này có hai dòng, app chỉ dùng dòng đầu");
    seen.add(food.id);
    if (foldText(unit) !== foldText(food.unit)) {
      return nothing(
        `AI tính cho 1 ${unit}, món của bạn tính theo ${food.unit} nên không dùng được`,
      );
    }
    const added: Nutrients = {};
    for (const key of missingNutrients(food)) {
      if (nutrients[key] !== undefined) added[key] = nutrients[key];
    }
    if (Object.keys(added).length === 0) return nothing("Không có chỉ số mới");
    const calories = compareCalories(food, nutrients);
    return {
      name: food.name,
      food,
      added,
      isDoubtful: calories !== null,
      notes: [...(calories ? [calories] : []), ...warnings],
    };
  });
}
