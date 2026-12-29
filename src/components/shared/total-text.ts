/** A total as text: "?" when nothing is known, "≥" when some foods lack data. Unknown is never 0. */
export function totalText(
  value: number,
  isPartial: boolean,
  format: (value: number) => string,
): string {
  if (!isPartial) return format(value);
  return value > 0 ? `≥ ${format(value)}` : "?";
}
