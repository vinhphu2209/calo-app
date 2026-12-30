import { expect, it } from "vitest";

import { buildFillPrompt, matchFills } from "./fill";
import { parsePastedFoods } from "./paste";
import type { Food } from "./schema";

const food = (id: string, name: string, more: Partial<Food> = {}): Food => ({
  id,
  name,
  category: "other",
  unit: "lạng",
  nutrients: { kcal: 130, protein: 3 },
  isAnimal: false,
  price: null,
  dailyMax: null,
  isArchived: false,
  ...more,
});
const rice = food("1", "Cơm trắng");
const egg = food("2", "Trứng gà", { unit: "quả", nutrients: {} });

const HEADER = "Tên | Đơn vị | Calo (kcal) | Đạm (g) | Chất xơ (g) | Kẽm (mg)";
const fill = (foods: Food[], ...rows: string[]) =>
  matchFills(parsePastedFoods([HEADER, ...rows].join("\n")).foods, foods);

it("adds only what is missing", () => {
  const [result] = fill([rice, egg], "Cơm trắng | lạng | 128 | 2.7 | 0.4 | ?");
  expect(result).toEqual({
    name: "Cơm trắng",
    food: rice,
    added: { fibre: 0.4 },
    isDoubtful: false,
    notes: [],
  });
});

it("finds a food without its diacritics, unless two foods could be meant", () => {
  const row = "Com trang | lạng | 130 | 3 | 0.4 | 1";
  expect(fill([rice], row)[0]?.food).toBe(rice);
  expect(fill([rice, food("3", "Cơm Trang")], row)[0]?.food).toBeNull();
});

it("refuses another unit, a second line and an unknown food", () => {
  const results = fill(
    [rice, egg],
    "Trứng gà | lạng | 150 | 12 | 0 | 1",
    "Cơm trắng | lạng | 130 | 3 | 0.4 | 1",
    "Cơm trắng | lạng | 130 | 3 | 9 | 9",
    "Phở | lạng | 130 | 3 | 0.4 | 1",
  );
  expect(results.map(({ added }) => added)).toEqual([{}, { fibre: 0.4, zinc: 1 }, {}, {}]);
  expect(results.map(({ notes }) => notes.length)).toEqual([1, 0, 1, 1]);
});

it("points out calories of another food", () => {
  const [result] = fill([rice], "Cơm trắng | lạng | 350 | 3 | 0.4 | 1");
  expect(result?.added).toEqual({ fibre: 0.4, zinc: 1 });
  expect(result?.isDoubtful).toBe(true);
  expect(result?.notes).toEqual([expect.stringContaining("AI ghi 350 kcal")]);
});

it("asks with the unit and what is known", () => {
  const prompt = buildFillPrompt([rice, egg]);
  expect(prompt).toContain(
    "- Tên: Cơm trắng. Đơn vị: lạng (đã biết cho 1 lạng: Calo 130 kcal; Đạm 3 g)",
  );
  expect(prompt).toContain("- Tên: Trứng gà. Đơn vị: quả\n");
});
