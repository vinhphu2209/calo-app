import { describe, expect, it } from "vitest";

import {
  pressBackspace,
  pressKey,
  type QuantityInput,
  quantityInput,
  readExpression,
  readQuantity,
} from "./quantity-input";

const type = (start: QuantityInput, keys: string) => [...keys].reduce(pressKey, start);

describe("quantity input", () => {
  it("replaces the suggested value with the first digit", () => {
    expect(type(quantityInput(1.25), "2,5").text).toBe("2,5");
  });

  it("goes on calculating with the suggested value after an operator", () => {
    const input = type(quantityInput(2.65), "-1,2");
    expect(input.text).toBe("2,65-1,2");
    expect(readQuantity(input)).toBe(1.45);
    expect(readExpression(input)).toBe("2,65-1,2");
  });

  it("does not write thousands separators, which would be read as decimals", () => {
    expect(readQuantity(quantityInput(1500))).toBe(1500);
  });

  it("replaces an operator with the next one and ignores a second comma", () => {
    expect(type(quantityInput(0), "2×÷4").text).toBe("2÷4");
    expect(type(quantityInput(0), "1,2,5").text).toBe("1,25");
    expect(type(quantityInput(0), ",5").text).toBe("0,5");
  });

  it("reads an unfinished calculation", () => {
    expect(readQuantity(type(quantityInput(0), "2,65-"))).toBe(2.65);
    expect(readQuantity(quantityInput(0))).toBe(0);
  });

  it("clears a suggested value with one backspace", () => {
    expect(pressBackspace(quantityInput(1.25)).text).toBe("");
    expect(pressBackspace({ text: "12", isFresh: false }).text).toBe("1");
  });
});
