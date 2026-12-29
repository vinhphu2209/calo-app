import { evaluateExpression, formatQuantity, isCalculation, MAX_QUANTITY } from "@/lib/domain";

/** What a quantity field holds. A fresh value is replaced by the first digit, like a selected cell. */
export type QuantityInput = { text: string; isFresh: boolean };

const MAX_LENGTH = 40;

export function quantityInput(value: number): QuantityInput {
  return { text: value > 0 ? formatQuantity(value).replaceAll(".", "") : "", isFresh: true };
}

export function pressKey({ text, isFresh }: QuantityInput, key: string): QuantityInput {
  const isOperator = /[-+×÷]/.test(key);
  // An operator goes on calculating with the value that is there.
  let base = isFresh && !isOperator ? "" : text;
  if (isOperator) {
    if (base === "") return { text, isFresh };
    base = base.replace(/[-+×÷,]+$/, "");
  }
  if (key === ",") {
    const current = /[\d,]*$/.exec(base)?.[0] ?? "";
    if (current.includes(",")) return { text: base, isFresh: false };
    if (current === "") base += "0";
  }
  if (base.length >= MAX_LENGTH) return { text: base, isFresh: false };
  return { text: base + key, isFresh: false };
}

export function pressBackspace({ text, isFresh }: QuantityInput): QuantityInput {
  return { text: isFresh ? "" : text.slice(0, -1), isFresh: false };
}

/** The number that is meant so far: "2,65-" counts as 2.65. Null when nothing can be read. */
export function readQuantity({ text }: QuantityInput): number | null {
  if (text === "") return 0;
  return evaluateExpression(text.replace(/[-+×÷,]+$/, ""));
}

/** False for more than the database takes, which is a slip of the finger. */
export function isPossible(quantity: number | null): quantity is number {
  return quantity !== null && quantity >= 0 && quantity <= MAX_QUANTITY;
}

/** The calculation to keep, or null for a plain number. */
export function readExpression({ text }: QuantityInput): string | null {
  return isCalculation(text) ? text : null;
}
