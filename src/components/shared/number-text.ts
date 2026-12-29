type ReadOptions = {
  /** The value has no decimals, such as a price in đồng, so a comma separates thousands too. */
  isWhole?: boolean;
};

/**
 * Null when empty, NaN when it is not a number. The Vietnamese way: "15.000" is fifteen thousand and
 * "1,5" is one and a half. A dot that cannot separate thousands, as in "1.5", is a decimal sign.
 */
export function readNumberField(
  text: string,
  { isWhole = false }: ReadOptions = {},
): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (isWhole && /^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(trimmed)) {
    return Number(trimmed.replace(/[.,]/g, ""));
  }
  if (/^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d*)?$/.test(trimmed)) {
    return Number(trimmed.replaceAll(".", "").replace(",", "."));
  }
  return /^\d+(?:[.,]\d*)?$/.test(trimmed) ? Number(trimmed.replace(",", ".")) : NaN;
}

export function toNumberField(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value).replace(".", ",");
}
