import { SALESPERSON_VARIANTS } from "../constants";

const collapse = (name: string) => name.trim().replace(/\s+/g, " ");

const CANONICAL_BY_KEY = new Map<string, string>();
for (const [variant, canonical] of Object.entries(SALESPERSON_VARIANTS)) {
  CANONICAL_BY_KEY.set(collapse(variant).toLowerCase(), canonical);
  CANONICAL_BY_KEY.set(canonical.toLowerCase(), canonical);
}

export function normalizeSalesperson(raw: string): string {
  const name = collapse(raw);
  const mapped = CANONICAL_BY_KEY.get(name.toLowerCase());
  if (mapped) return mapped;

  // Re-case only names typed entirely in one case, so "McDonald" survives.
  if (name !== name.toLowerCase() && name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());
}
