/**
 * Figures for the Data Quality Report that `cleaning_log` does not store. They
 * are recalculated from the source workbook with the same pipeline the seed uses.
 * Server only: it reads from disk.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { format, parseISO } from "date-fns";
import { cache } from "react";
import * as XLSX from "xlsx";
import {
  cleanShipmentData,
  findDateViolations,
  getRateToInr,
  parseDateCell,
  type DateColumn,
  type RawShipmentRow,
} from "./cleaning";
import { ZONE_BRANCH_MAP } from "./constants";

/** Months each column covers, as shown by its unambiguous text dates. */
const COLUMN_MONTHS: Record<DateColumn, number[]> = {
  booking_date: [9, 10, 11],
  invoice_date: [9, 10, 11, 12],
  payment_date: [9, 10, 11, 12],
};

export interface DateExample {
  jobNo: string;
  stored: string;
  corrected: string;
  invoice: string | null;
}

const monthOf = (iso: string) => Number(iso.slice(5, 7));

export const getReportData = cache(async () => {
  const file = await readFile(path.join(process.cwd(), "data", "dataset.xlsx"));
  const sheet = XLSX.read(file).Sheets.shipments;
  if (!sheet) throw new Error('Sheet "shipments" not found');
  const raw = XLSX.utils.sheet_to_json<RawShipmentRow>(sheet, { defval: null });
  const { cleanedShipments, cleaningReport } = cleanShipmentData(raw);
  // One row per job, matching the pipeline, which drops exact duplicate copies.
  const unique = [...new Map(raw.map((row) => [String(row.job_no).trim(), row])).values()];
  const cleanByJob = new Map(cleanedShipments.map((s) => [s.job_no, s]));

  // Date cells: how many were swapped, and how many could be read either way.
  const columns = (Object.keys(COLUMN_MONTHS) as DateColumn[]).map((column) => {
    const parsed = unique.map((row) => parseDateCell(row[column], column));
    const swapped = parsed.filter((p) => p.swapped);
    return {
      column,
      text: unique.filter((row) => typeof row[column] === "string").length,
      serial: unique.filter((row) => typeof row[column] === "number").length,
      swapped: swapped.length,
      bothPlausible: swapped.filter((p) => COLUMN_MONTHS[column].includes(monthOf(p.uncorrected!))).length,
    };
  });

  // Booking month distribution across all raw rows, as stored and as corrected.
  const booking = raw.map((row) => ({
    jobNo: String(row.job_no),
    ...parseDateCell(row.booking_date, "booking_date"),
  }));
  const serialBookingDays = unique
    .filter((row) => typeof row.booking_date === "number")
    .map((row) => Number(parseDateCell(row.booking_date, "booking_date").uncorrected!.slice(8)));
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: format(new Date(2026, index, 1), "MMM"),
    stored: booking.filter((b) => monthOf(b.uncorrected!) === index + 1).length,
    corrected: booking.filter((b) => monthOf(b.value!) === index + 1).length,
  }));

  const toExample = (b: (typeof booking)[number]): DateExample => ({
    jobNo: b.jobNo,
    stored: format(parseISO(b.uncorrected!), "d MMM yyyy"),
    corrected: format(parseISO(b.value!), "d MMM yyyy"),
    invoice: cleanByJob.get(b.jobNo)?.invoice_date ?? null,
  });
  const inRange = (iso: string) => COLUMN_MONTHS.booking_date.includes(monthOf(iso));
  const swappedBookings = booking.filter((b) => b.swapped);
  const clearExamples = swappedBookings.filter((b) => !inRange(b.uncorrected!)).slice(0, 3).map(toExample);
  const ambiguousExamples = swappedBookings
    .filter((b) => b.value === "2026-10-09" && findDateViolations(cleanByJob.get(b.jobNo)!).length === 0)
    .slice(0, 1)
    .map(toExample);

  // Out-of-order rows where the stored booking date would have fitted the invoice.
  const doubtful = swappedBookings
    .filter((b) => {
      const invoice = cleanByJob.get(b.jobNo)?.invoice_date;
      return invoice && invoice < b.value! && invoice >= b.uncorrected! && inRange(b.uncorrected!);
    })
    .map((b) => b.jobNo);

  // Revenue at each stage of cleaning.
  const revenueOf = (rows: { revenue: number; currency: string }[]) =>
    rows.reduce((sum, r) => sum + Math.round(r.revenue * getRateToInr(r.currency) * 100), 0) / 100;
  const rawAmounts = raw.map((r) => ({ revenue: Number(r.revenue), currency: String(r.currency) }));
  const active = cleanedShipments.filter((s) => s.status !== "Cancelled");

  const zoneByBranch = new Map(
    Object.entries(ZONE_BRANCH_MAP).flatMap(([zone, branches]) => branches.map((b) => [b as string, zone])),
  );

  return {
    // Recalculated here so the page is right even if `cleaning_log` was seeded earlier.
    dateIssue: cleaningReport[0],
    rawRows: raw.length,
    uniqueRows: cleanedShipments.length,
    duplicates: raw.length - cleanedShipments.length,
    cancelled: cleanedShipments.length - active.length,
    analysed: active.length,
    columns,
    months,
    clearExamples,
    ambiguousExamples,
    doubtful,
    // Serial booking dates whose day is not a covered month, so are left as stored.
    genuineBookingSerials: serialBookingDays.filter((day) => !COLUMN_MONTHS.booking_date.includes(day)).length,
    impossibleToSwap: serialBookingDays.filter((day) => day > 12).length,
    nameSpellings: new Set(
      raw.map((r) => String(r.salesperson)).filter((name) => !cleanedShipments.some((s) => s.salesperson === name)),
    ).size,
    zoneErrorsInSource: raw.filter((r) => zoneByBranch.get(String(r.branch)) !== r.zone).length,
    revenue: {
      unconverted: rawAmounts.reduce((sum, r) => sum + Math.round(r.revenue * 100), 0) / 100,
      allRows: revenueOf(rawAmounts),
      deduplicated: revenueOf(cleanedShipments),
      clean: revenueOf(active),
    },
  };
});

export type ReportData = Awaited<ReturnType<typeof getReportData>>;
