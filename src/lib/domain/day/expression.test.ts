import { describe, expect, it } from "vitest";

import { evaluateExpression, isCalculation } from "./expression";

describe("evaluateExpression", () => {
  it.each([
    ["1.25", 1.25],
    ["1,25", 1.25],
    [".5", 0.5],
    ["2.65-1.2", 1.45],
    ["=0.875*3", 2.625],
    ["0,875×3", 2.625],
    ["25/5", 5],
    ["25÷5+1", 6],
    ["1+2*3", 7],
    ["(1+2)*3", 9],
    ["0.1+0.2", 0.3],
    ["3−1", 2],
    ["1/3", 0.333],
  ])("%s = %d", (text, value) => {
    expect(evaluateExpression(text)).toBe(value);
  });

  it.each(["", "abc", "1+", "(1+2", "1/0", "1 2", "1..2", "*3", "2)"])("rejects %j", (text) => {
    expect(evaluateExpression(text)).toBeNull();
  });
});

it("knows a calculation from a number", () => {
  expect(isCalculation("2.65-1.2")).toBe(true);
  expect(isCalculation("1.25")).toBe(false);
});
