import { EXCHANGE_RATES } from "../constants";

export function getRateToInr(currency: string): number {
  if (currency === "INR") return 1;
  if (currency === "USD" || currency === "AED") return EXCHANGE_RATES[currency];
  throw new Error(`No exchange rate for currency: ${currency}`);
}

/** Converts to INR, rounded to 2 decimals to match NUMERIC(12,2). */
export function toInr(amount: number, currency: string): number {
  return Math.round(amount * getRateToInr(currency) * 100) / 100;
}
