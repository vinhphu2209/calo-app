import { describe, expect, it } from "vitest";

import type { DayKey } from "../time";
import { buildMealPrompt, freeNames, parsePastedMeal, quickMeal } from "./meal";
import { buildFoodPrompt } from "./paste";

const day = "2026-12-30" as DayKey;
const columnsOf = (prompt: string) => prompt.split("\n").find((line) => line.startsWith("Tên |"));

describe("buildMealPrompt", () => {
  it("asks for whole portions in the columns that the app reads", () => {
    const prompt = buildMealPrompt("Ăn nửa dĩa cơm");
    expect(prompt).toContain("Ghi chú của tôi: Ăn nửa dĩa cơm");
    expect(prompt).toContain("dầu mỡ");
    expect(prompt).not.toContain('"lạng" nghĩa là');
    expect(columnsOf(prompt)).toBe(columnsOf(buildFoodPrompt()));
  });

  it("leaves out an empty note", () => {
    expect(buildMealPrompt("  ")).not.toContain("Ghi chú của tôi");
  });
});

describe("parsePastedMeal", () => {
  it("counts a dish without a unit as one portion", () => {
    const { foods } = parsePastedMeal("Tên | Calo\nBún bò | 500");
    expect(foods[0]?.fields).toMatchObject({ name: "Bún bò", unit: "phần" });
    expect(foods[0]?.warnings).toEqual(["Chưa có đơn vị, app lấy phần"]);
  });

  it.each(["lạng", "100g", "100 g", "gram", "ml"])("warns about values per %s", (unit) => {
    const { foods } = parsePastedMeal(`Tên | Đơn vị | Calo\nSườn | ${unit} | 250`);
    expect(foods[0]?.warnings).toEqual([
      `AI tính cho 1 ${unit}, không phải cả phần ăn. Bạn hỏi lại AI hoặc sửa khối lượng sau khi lưu.`,
    ]);
  });

  it("does not warn about a dish", () => {
    const { foods } = parsePastedMeal("Tên | Đơn vị | Calo\nPhở | tô | 450");
    expect(foods[0]?.warnings).toEqual([]);
  });
});

describe("quickMeal", () => {
  it("keeps what was not typed unknown", () => {
    const fields = quickMeal({
      name: " Cơm tấm ",
      kcal: 700,
      protein: null,
      price: null,
      isAnimal: false,
    });
    expect(fields).toMatchObject({ name: "Cơm tấm", unit: "phần", nutrients: { kcal: 700 } });
    expect(fields?.price).toBeNull();
    expect(Object.keys(fields?.nutrients ?? {})).toEqual(["kcal"]);
  });

  it("keeps protein, price and a real 0", () => {
    const typed = { name: "Trà đá", kcal: 0, protein: 0, price: 5000, isAnimal: false };
    expect(quickMeal(typed)).toMatchObject({ nutrients: { kcal: 0, protein: 0 }, price: 5000 });
  });

  it.each([
    { name: "", kcal: 700 },
    { name: "X", kcal: null },
    { name: "X", kcal: NaN },
    { name: "X", kcal: 700, protein: NaN },
  ])("refuses $name with $kcal kcal", (typed) => {
    expect(quickMeal({ protein: null, price: null, isAnimal: false, ...typed })).toBeNull();
  });
});

describe("freeNames", () => {
  it("adds the day to a name that exists, and a number after that", () => {
    const taken = ["Phở", "Bún bò", "Bún bò (30/12)"];
    expect(freeNames(["Cơm tấm", "Phở", "Bún bò"], taken, day)).toEqual([
      "Cơm tấm",
      "Phở (30/12)",
      "Bún bò (30/12, 2)",
    ]);
  });

  it("tells two dishes of one meal apart", () => {
    expect(freeNames(["Phở", "Phở"], [], day)).toEqual(["Phở", "Phở (30/12)"]);
  });

  it("stays within the longest name that can be saved", () => {
    const long = "a".repeat(80);
    const [name = ""] = freeNames([long], [long], day);
    expect(name).toHaveLength(80);
    expect(name.endsWith(" (30/12)")).toBe(true);
  });
});
