import { roundQuantity } from "../nutrition";

const TOKEN = /\s*(\d+(?:[.,]\d*)?|[.,]\d+|[-+*/()×÷−x])/y;

function tokenize(text: string): string[] | null {
  const tokens: string[] = [];
  TOKEN.lastIndex = 0;
  const source = text.trim();
  while (TOKEN.lastIndex < source.length) {
    const match = TOKEN.exec(source);
    if (!match?.[1]) return null;
    tokens.push(
      match[1].replace(",", ".").replace(/[×x]/, "*").replace("÷", "/").replace("−", "-"),
    );
  }
  return tokens;
}

/**
 * Calculates what is typed into a quantity, like a cell of the sheet. Null when it is incomplete,
 * wrong, or not a finite number.
 *
 * @example evaluateExpression("2.65-1.2") // 1.45
 * @example evaluateExpression("0,875×3") // 2.625
 */
export function evaluateExpression(text: string): number | null {
  const tokens = tokenize(text.replace(/^\s*=/, ""));
  if (!tokens || tokens.length === 0) return null;
  let position = 0;

  function parseSum(): number {
    let value = parseProduct();
    while (tokens?.[position] === "+" || tokens?.[position] === "-") {
      const operator = tokens[position++];
      const right = parseProduct();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }
  function parseProduct(): number {
    let value = parseFactor();
    while (tokens?.[position] === "*" || tokens?.[position] === "/") {
      const operator = tokens[position++];
      const right = parseFactor();
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }
  function parseFactor(): number {
    const token = tokens?.[position++];
    if (token === "-") return -parseFactor();
    if (token === "(") {
      const value = parseSum();
      return tokens?.[position++] === ")" ? value : NaN;
    }
    return token === undefined ? NaN : Number(token);
  }

  const value = parseSum();
  if (position !== tokens.length || !Number.isFinite(value)) return null;
  return roundQuantity(value);
}

/** True when the text is more than a plain number, so it is worth keeping. */
export function isCalculation(text: string): boolean {
  return /[-+*/×÷−x(]/.test(text.replace(/^\s*[=-]/, ""));
}
