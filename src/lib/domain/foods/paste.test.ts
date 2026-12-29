import { describe, expect, it } from "vitest";

import { NUTRIENT_KEYS } from "../nutrition";
import { buildFoodPrompt, parsePastedFoods } from "./paste";
import { searchFoods } from "./search";

const COUNT = NUTRIENT_KEYS.length + 4;
/** A full line: the given values, then "?" for the rest. */
const line = (...cells: string[]) =>
  [...cells, ...Array<string>(COUNT - cells.length).fill("?")].join(" | ");
const header = buildFoodPrompt()
  .split("\n")
  .find((text) => text.startsWith("Tên |"))!;

describe("parsePastedFoods", () => {
  it("reads a line in the order of the prompt", () => {
    const { foods, problems } = parsePastedFoods(
      line("Ức gà chín", "Giàu đạm", "lạng", "1", "165", "31", "0", "3.6"),
    );
    expect(problems).toEqual([]);
    expect(foods).toEqual([
      {
        fields: {
          name: "Ức gà chín",
          category: "protein",
          unit: "lạng",
          isAnimal: true,
          nutrients: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 },
          price: null,
          dailyMax: null,
        },
        warnings: [],
      },
    ]);
  });

  it("reads a Markdown table with a header, fences and sentences around it", () => {
    const rule = Array(COUNT).fill("---").join("|");
    const text = `Đây là kết quả:\n\`\`\`\n| ${header} |\n|${rule}|\n| ${line("Bơ", "Giàu béo", "lạng", "0", "160")} |\n\`\`\``;
    const { foods, problems } = parsePastedFoods(text);
    expect(problems).toEqual([]);
    expect(foods.map((food) => food.fields.name)).toEqual(["Bơ"]);
  });

  it("follows the order of the header", () => {
    const { foods } = parsePastedFoods("Calo (kcal) | Tên | Đạm\n52 | Táo | 0,3");
    expect(foods[0]?.fields).toMatchObject({
      name: "Táo",
      unit: "lạng",
      nutrients: { kcal: 52, protein: 0.3 },
    });
  });

  it("accepts commas when the number of columns is right", () => {
    const { foods } = parsePastedFoods(
      line("Táo", "Trái cây", "lạng", "0", "52").replaceAll(" | ", ","),
    );
    expect(foods[0]?.fields.nutrients).toEqual({ kcal: 52 });
  });

  it("keeps unknown values unknown", () => {
    const { foods } = parsePastedFoods(line("X", "Khác", "gói", "0", "?", "-", "", "N/A"));
    expect(foods[0]?.fields.nutrients).toEqual({});
    expect(foods[0]?.warnings).toEqual(["Chưa có calo"]);
  });

  it("warns about calories that do not match and values it cannot read", () => {
    const { foods } = parsePastedFoods(
      line("X", "Khác", "gói", "0", "900", "10", "10", "1", "0/13"),
    );
    expect(foods[0]?.warnings).toEqual([
      "Không đọc được: Chất xơ",
      "Calo 900 lệch so với 89 tính từ đạm, carbs và béo",
    ]);
  });

  it("reads thousands, and asks to check a number that can mean two things", () => {
    const { foods } = parsePastedFoods(
      "Tên | Đơn vị | Calo | Kali | Natri | Canxi | Sắt\nX | tô | 500 | 1,200 mg | 1.200 | 1,234.5 | 0,125",
    );
    expect(foods[0]?.fields.nutrients).toEqual({
      kcal: 500,
      potassium: 1200,
      sodium: 1.2,
      calcium: 1234.5,
      iron: 0.125,
    });
    expect(foods[0]?.warnings).toEqual([
      "Kiểm tra lại: Kali ghi 1,200 mg, app đọc là 1.200",
      "Kiểm tra lại: Natri ghi 1.200, app đọc là 1,2",
    ]);
  });

  it("knows other names of columns, and tells which ones it skips", () => {
    const { foods, problems } = parsePastedFoods(
      "Tên món | Đơn vị tính | Calo (kcal) | Béo (g) | Vitamin D (IU) | Vitamin D3 (mcg) | Đường\nX | tô | 500 | 15 | 40 | 1 | 9",
    );
    expect(foods[0]?.fields).toMatchObject({
      name: "X",
      unit: "tô",
      nutrients: { kcal: 500, fat: 15, vitaminD: 40 },
    });
    expect(problems).toEqual([
      {
        line: 1,
        message: "Không đọc được cột: Vitamin D3 (mcg), Đường. App bỏ qua các cột này.",
      },
    ]);
  });

  it("tells when the unit is missing", () => {
    expect(parsePastedFoods("Tên | Calo\nTáo | 52").foods[0]?.warnings).toEqual([
      "Chưa có đơn vị, app lấy lạng",
    ]);
  });

  it("reports a line with the wrong number of columns", () => {
    expect(parsePastedFoods("X | Khác | gói").problems).toEqual([
      { line: 1, message: `Có 3 cột, cần ${COUNT} cột` },
    ]);
  });
});

it("finds foods without diacritics", () => {
  const foods = [{ name: "Da gà" }, { name: "Gà ta" }, { name: "Đậu phụ" }];
  expect(searchFoods(foods, "ga").map((food) => food.name)).toEqual(["Gà ta", "Da gà"]);
  expect(searchFoods(foods, "dau phu")).toEqual([{ name: "Đậu phụ" }]);
});
