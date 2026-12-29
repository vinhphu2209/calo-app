import { expect, it } from "vitest";

import { readNumberField, toNumberField } from "./number-text";

it("reads numbers the Vietnamese way", () => {
  const read = (text: string) => readNumberField(text);
  expect(["15.000", "1.500.000", "1.234,5"].map(read)).toEqual([15_000, 1_500_000, 1234.5]);
  expect(["1,5", "1.5", "1,234", "0.125", "68,", "15000"].map(read)).toEqual([
    1.5, 1.5, 1.234, 0.125, 68, 15_000,
  ]);
  expect(read(" ")).toBeNull();
  expect(["abc", "-1", "1.5.2", "1,2,3"].map(read)).toEqual([NaN, NaN, NaN, NaN]);
});

it("takes a comma as a thousands separator only for whole numbers", () => {
  const read = (text: string) => readNumberField(text, { isWhole: true });
  expect(["15,000", "15.000", "1,500,000", "15000"].map(read)).toEqual([
    15_000, 15_000, 1_500_000, 15_000,
  ]);
  // Refused by the schema of the price.
  expect(read("15,5")).toBe(15.5);
});

it("reads back what it wrote", () => {
  for (const value of [0, 0.125, 1.234, 15_000, 1234.567]) {
    expect(readNumberField(toNumberField(value))).toBe(value);
  }
  expect(toNumberField(null)).toBe("");
});
