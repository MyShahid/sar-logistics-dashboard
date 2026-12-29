const LAKH = 100_000;
const CRORE = 10_000_000;

const numberFormat = new Intl.NumberFormat("en-IN");

/** Indian digit grouping, e.g. 1234567 -> "12,34,567". */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** 361526656.3 -> "₹36.15 Cr", 261000 -> "₹2.61L", 45000 -> "₹45,000". */
export function formatIndianCurrency(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const value = Math.abs(amount);

  if (value >= CRORE) return `${sign}₹${(value / CRORE).toFixed(2)} Cr`;
  if (value >= LAKH) return `${sign}₹${(value / LAKH).toFixed(2)}L`;
  return `${sign}₹${formatNumber(Math.round(value))}`;
}

/** Takes a percentage, not a fraction: 14.2 -> "14.20%". */
export function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`;
}
