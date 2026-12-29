/**
 * The workbook holds two kinds of date cell:
 *  - text "dd/mm/yyyy", which is correct as written;
 *  - Excel serial numbers. Most were read as mm/dd and have day and month
 *    swapped. A serial whose day is not a month the column covers cannot be a
 *    swap (it would give an impossible or out-of-range month), so it is a
 *    genuine date and is left alone.
 *
 * Rows must be parsed with SheetJS defaults (no `cellDates` or `cellNF`), which
 * keep serials as numbers and so avoid timezone shifts.
 */

export type DateColumn = "booking_date" | "invoice_date" | "payment_date";

/** Months each column covers, taken from its unambiguous text dates. */
const DATA_MONTHS: Record<DateColumn, readonly number[]> = {
  booking_date: [9, 10, 11],
  invoice_date: [9, 10, 11, 12],
  payment_date: [9, 10, 11, 12],
};

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
const DAY_MS = 86_400_000;

export interface ParsedDate {
  /** The corrected date, "YYYY-MM-DD". */
  value: string | null;
  /** The date as the cell reads without correction, "YYYY-MM-DD". */
  uncorrected: string | null;
  swapped: boolean;
}

function toIso(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`Invalid date: year ${year}, month ${month}, day ${day}`);
  }
  return date.toISOString().slice(0, 10);
}

export function parseDateCell(raw: unknown, column: DateColumn): ParsedDate {
  if (raw === null || raw === undefined || raw === "") {
    return { value: null, uncorrected: null, swapped: false };
  }

  if (typeof raw === "number") {
    const date = new Date(EXCEL_EPOCH_MS + Math.floor(raw) * DAY_MS);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    const uncorrected = toIso(year, month, day);
    const swapped = DATA_MONTHS[column].includes(day);
    const value = swapped ? toIso(year, day, month) : uncorrected;
    return { value, uncorrected, swapped: value !== uncorrected };
  }

  if (typeof raw === "string") {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
    if (match) {
      const value = toIso(Number(match[3]), Number(match[2]), Number(match[1]));
      return { value, uncorrected: value, swapped: false };
    }
  }

  throw new Error(`Unrecognised ${column} value: ${String(raw)}`);
}

export interface ShipmentDates {
  booking_date: string | null;
  invoice_date: string | null;
  payment_date: string | null;
}

export const DATE_RULES = [
  { key: "invoice_before_booking", earlier: "booking_date", later: "invoice_date", label: "invoice before booking" },
  { key: "payment_before_invoice", earlier: "invoice_date", later: "payment_date", label: "payment before invoice" },
  { key: "payment_before_booking", earlier: "booking_date", later: "payment_date", label: "payment before booking" },
] as const;

export function findDateViolations(dates: ShipmentDates) {
  return DATE_RULES.filter(({ earlier, later }) => {
    const from = dates[earlier];
    const to = dates[later];
    return from !== null && to !== null && to < from;
  });
}
