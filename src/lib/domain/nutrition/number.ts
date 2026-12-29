/** Three decimals, like the database. Hides the noise of adding decimals such as 0.1 + 0.2. */
export function roundQuantity(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/** @example formatNumber(1866.3) // "1.866"; formatNumber(0.625, 2) // "0,63" */
export function formatNumber(value: number, maxDecimals = 0): string {
  const rounded = Number(value.toFixed(maxDecimals));
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: maxDecimals }).format(
    // Avoids "-0".
    rounded === 0 ? 0 : rounded,
  );
}

/** Whole numbers from 100 on, one decimal below that, two below 1. */
export function formatAmount(value: number): string {
  return formatNumber(value, value >= 100 ? 0 : value >= 1 ? 1 : 2);
}

/** @example formatQuantity(1.25) // "1,25" */
export function formatQuantity(value: number): string {
  return formatNumber(value, 3);
}
