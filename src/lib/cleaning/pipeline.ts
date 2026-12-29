import { ZONE_BRANCH_MAP } from "../constants";
import type {
  CleaningAction,
  CleaningLogEntry,
  Severity,
  Shipment,
  ShipmentDirection,
  ShipmentStatus,
  TransportMode,
} from "../types";
import { getRateToInr, toInr } from "./currency";
import { DATE_RULES, findDateViolations, parseDateCell, type ShipmentDates } from "./dates";
import { normalizeSalesperson } from "./names";

/** One row as returned by `XLSX.utils.sheet_to_json(sheet, { defval: null })`. */
export type RawShipmentRow = Record<string, unknown>;

/** A shipment ready to insert; the database assigns `id`. */
export type CleanedShipment = Omit<Shipment, "id">;

export interface CleaningResult {
  cleanedShipments: CleanedShipment[];
  cleaningReport: CleaningLogEntry[];
}

interface WorkingRow {
  shipment: CleanedShipment;
  uncorrected: ShipmentDates;
}

type Example = Record<string, string | number | boolean | null>;

const EXAMPLE_LIMIT = 3;

function text(row: RawShipmentRow, column: string): string {
  const value = row[column];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Job ${String(row.job_no)}: missing ${column}`);
  }
  return value;
}

function amount(row: RawShipmentRow, column: string): number {
  const value = row[column];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Job ${String(row.job_no)}: ${column} is not a number`);
  }
  return value;
}

function oneOf<T extends string>(row: RawShipmentRow, column: string, allowed: readonly T[]): T {
  const value = text(row, column);
  if (!(allowed as readonly string[]).includes(value)) {
    throw new Error(`Job ${String(row.job_no)}: unexpected ${column} "${value}"`);
  }
  return value as T;
}

function zoneForBranch(branch: string): string {
  const match = Object.entries(ZONE_BRANCH_MAP).find(([, branches]) =>
    (branches as readonly string[]).includes(branch),
  );
  if (!match) throw new Error(`Unknown branch: ${branch}`);
  return match[0];
}

function pick(source: object, keys: string[]): Example {
  const record = source as Record<string, unknown>;
  return Object.fromEntries(
    ["job_no", ...keys].map((key) => [key, (record[key] ?? null) as Example[string]]),
  );
}

function entry(
  issue_number: number,
  issue_title: string,
  severity: Severity,
  action_taken: CleaningAction,
  rows_affected: number,
  description: string,
  before: unknown,
  after: unknown,
): CleaningLogEntry {
  return {
    id: issue_number,
    issue_number,
    issue_title,
    severity,
    description,
    rows_affected,
    action_taken,
    before_example: before,
    after_example: after,
    created_at: null,
  };
}

export function cleanShipmentData(rawRows: RawShipmentRow[]): CleaningResult {
  const report: CleaningLogEntry[] = [];

  // Issue 1: parse every row, correcting swapped dates.
  const dateBefore: Example[] = [];
  const dateAfter: Example[] = [];
  const swaps = { booking_date: 0, invoice_date: 0, payment_date: 0 };
  let swappedRows = 0;

  let rows: WorkingRow[] = rawRows.map((raw) => {
    const booking = parseDateCell(raw.booking_date, "booking_date");
    const invoice = parseDateCell(raw.invoice_date, "invoice_date");
    const payment = parseDateCell(raw.payment_date, "payment_date");
    if (booking.value === null) throw new Error(`Job ${String(raw.job_no)}: missing booking_date`);

    if (booking.swapped) swaps.booking_date++;
    if (invoice.swapped) swaps.invoice_date++;
    if (payment.swapped) swaps.payment_date++;

    const revenue = amount(raw, "revenue");
    const cost = amount(raw, "cost");
    const shipment: CleanedShipment = {
      job_no: text(raw, "job_no").trim(),
      booking_date: booking.value,
      branch: text(raw, "branch").trim(),
      zone: text(raw, "zone").trim(),
      salesperson: text(raw, "salesperson"),
      customer: text(raw, "customer").trim(),
      mode: oneOf<TransportMode>(raw, "mode", ["Sea", "Air"]),
      direction: oneOf<ShipmentDirection>(raw, "direction", ["Import", "Export"]),
      origin: text(raw, "origin").trim(),
      destination: text(raw, "destination").trim(),
      revenue,
      cost,
      currency: text(raw, "currency").trim(),
      revenue_inr: revenue,
      cost_inr: cost,
      invoice_date: invoice.value,
      payment_date: payment.value,
      status: oneOf<ShipmentStatus>(raw, "status", ["Delivered", "In transit", "Booked", "Cancelled"]),
      is_duplicate: false,
      cleaning_flags: [],
    };
    const uncorrected: ShipmentDates = {
      booking_date: booking.uncorrected,
      invoice_date: invoice.uncorrected,
      payment_date: payment.uncorrected,
    };

    if (booking.swapped || invoice.swapped || payment.swapped) {
      swappedRows++;
      const changed = (
        [["booking_date", booking], ["invoice_date", invoice], ["payment_date", payment]] as const
      ).filter(([, parsed]) => parsed.swapped);
      for (const [field, parsed] of changed) {
        shipment.cleaning_flags!.push({
          field,
          issue: "Day and month swapped by Excel",
          action: "auto_fixed",
          original_value: parsed.uncorrected,
          cleaned_value: parsed.value,
        });
      }
      if (dateBefore.length < EXAMPLE_LIMIT) {
        const keys = ["booking_date", "invoice_date", "payment_date"];
        dateBefore.push(pick({ job_no: shipment.job_no, ...uncorrected }, keys));
        dateAfter.push(pick(shipment, keys));
      }
    }
    return { shipment, uncorrected };
  });

  report.push(
    entry(
      1,
      "Day and month swapped in dates",
      "Critical",
      "auto_fixed",
      swappedRows,
      `Excel read dd/mm dates as mm/dd. Swapped back ${swaps.booking_date} booking, ${swaps.invoice_date} invoice and ${swaps.payment_date} payment dates.`,
      { rows: dateBefore },
      { rows: dateAfter },
    ),
  );

  // Issue 2: drop exact duplicate copies, keeping the first.
  const seen = new Map<string, string>();
  const removed: CleanedShipment[] = [];
  rows = rows.filter(({ shipment }) => {
    const signature = JSON.stringify(shipment);
    const first = seen.get(shipment.job_no);
    if (first === undefined) {
      seen.set(shipment.job_no, signature);
      return true;
    }
    // job_no is unique in the database, so differing rows need a human decision.
    if (first !== signature) {
      throw new Error(`Job ${shipment.job_no} appears twice with different data`);
    }
    removed.push(shipment);
    return false;
  });

  const removedJobs = removed.map((s) => s.job_no);
  const duplicateExamples = removed
    .slice(0, EXAMPLE_LIMIT)
    .map((s) => pick(s, ["booking_date", "customer", "revenue"]));
  report.push(
    entry(
      2,
      "Duplicate job numbers",
      "High",
      "excluded",
      removed.length,
      removed.length === 0
        ? "No duplicates found."
        : `Removed ${removed.length} exact duplicate copies: ${removedJobs.join(", ")}.`,
      { rows: duplicateExamples.flatMap((row) => [row, row]), job_nos: removedJobs },
      { rows: duplicateExamples },
    ),
  );

  /** Applies a per-row fix or check, then logs what it touched. */
  function step(options: {
    number: number;
    title: string;
    severity: Severity;
    action: CleaningAction;
    field: string;
    columns: string[];
    apply: (shipment: CleanedShipment) => boolean;
    describe: (count: number) => string;
  }) {
    const before: Example[] = [];
    const after: Example[] = [];
    let count = 0;

    for (const { shipment } of rows) {
      const original = { ...shipment };
      if (!options.apply(shipment)) continue;
      count++;

      const fixed = options.action === "auto_fixed";
      const field = options.field as keyof CleanedShipment;
      shipment.cleaning_flags!.push({
        field: options.field,
        issue: options.title,
        action: options.action,
        original_value: original[field],
        ...(fixed && { cleaned_value: shipment[field] }),
      });

      if (before.length < EXAMPLE_LIMIT) {
        before.push(pick(original, options.columns));
        after.push({
          ...pick(shipment, options.columns),
          ...(!fixed && { flag: options.title }),
        });
      }
    }

    report.push(
      entry(
        options.number,
        options.title,
        options.severity,
        options.action,
        count,
        options.describe(count),
        { rows: before },
        { rows: after },
      ),
    );
  }

  step({
    number: 3,
    title: "Salesperson name variants",
    severity: "Medium",
    action: "auto_fixed",
    field: "salesperson",
    columns: ["salesperson"],
    apply: (s) => {
      const name = normalizeSalesperson(s.salesperson);
      if (name === s.salesperson) return false;
      s.salesperson = name;
      return true;
    },
    describe: (n) => `Mapped ${n} name variants to their canonical spelling.`,
  });

  step({
    number: 4,
    title: "Zone does not match branch",
    severity: "High",
    action: "auto_fixed",
    field: "zone",
    columns: ["branch", "zone"],
    apply: (s) => {
      const zone = zoneForBranch(s.branch);
      if (zone === s.zone) return false;
      s.zone = zone;
      return true;
    },
    describe: (n) => `Reassigned ${n} shipments to the zone their branch belongs to.`,
  });

  step({
    number: 5,
    title: "Foreign currency amounts",
    severity: "Critical",
    action: "auto_fixed",
    field: "revenue_inr",
    columns: ["currency", "revenue", "cost", "revenue_inr", "cost_inr"],
    apply: (s) => {
      if (getRateToInr(s.currency) === 1) return false;
      s.revenue_inr = toInr(s.revenue, s.currency);
      s.cost_inr = toInr(s.cost, s.currency);
      return true;
    },
    describe: (n) => `Converted ${n} non-INR shipments to INR in revenue_inr and cost_inr.`,
  });

  let cancelledWithAmounts = 0;
  step({
    number: 6,
    title: "Cancelled jobs",
    severity: "Medium",
    action: "flagged",
    field: "status",
    columns: ["status", "revenue_inr", "cost_inr"],
    apply: (s) => {
      if (s.status !== "Cancelled") return false;
      if (s.revenue !== 0 || s.cost !== 0) cancelledWithAmounts++;
      return true;
    },
    describe: (n) =>
      `${n} cancelled jobs kept and excluded from KPIs; ${n - cancelledWithAmounts} have zero revenue and cost, ${cancelledWithAmounts} still carry amounts.`,
  });

  step({
    number: 7,
    title: "Negative margin",
    severity: "Medium",
    action: "flagged",
    field: "revenue_inr",
    columns: ["status", "revenue_inr", "cost_inr"],
    apply: (s) => s.revenue_inr < s.cost_inr,
    describe: (n) => `${n} jobs have revenue below cost. Values left unchanged.`,
  });

  step({
    number: 8,
    title: "Delivered without invoice",
    severity: "High",
    action: "flagged",
    field: "invoice_date",
    columns: ["status", "invoice_date", "revenue_inr"],
    apply: (s) => s.status === "Delivered" && s.invoice_date === null,
    describe: (n) => `${n} delivered jobs have no invoice date.`,
  });

  step({
    number: 9,
    title: "In transit but already paid",
    severity: "Medium",
    action: "flagged",
    field: "payment_date",
    columns: ["status", "invoice_date", "payment_date"],
    apply: (s) => s.status === "In transit" && s.payment_date !== null,
    describe: (n) => `${n} in-transit jobs already have a payment date.`,
  });

  // Issue 10: compare date ordering before and after the issue 1 correction.
  const countViolations = (dates: ShipmentDates[]) => {
    const counts = Object.fromEntries(DATE_RULES.map((rule) => [rule.key, 0]));
    let affected = 0;
    for (const item of dates) {
      const violations = findDateViolations(item);
      if (violations.length > 0) affected++;
      for (const violation of violations) counts[violation.key]++;
    }
    return { rows: affected, ...counts };
  };

  const beforeCounts = countViolations(rows.map((row) => row.uncorrected));
  const afterCounts = countViolations(rows.map((row) => row.shipment));
  const violationBefore: Example[] = [];
  const violationAfter: Example[] = [];

  for (const { shipment } of rows) {
    const violations = findDateViolations(shipment);
    for (const violation of violations) {
      shipment.cleaning_flags!.push({
        field: violation.later,
        issue: `Date order: ${violation.label}`,
        action: "flagged",
        original_value: shipment[violation.later],
      });
    }
    if (violations.length > 0 && violationBefore.length < EXAMPLE_LIMIT) {
      const keys = ["booking_date", "invoice_date", "payment_date"];
      violationBefore.push(pick(shipment, keys));
      violationAfter.push({
        ...pick(shipment, keys),
        flag: violations.map((v) => v.label).join(", "),
      });
    }
  }

  report.push(
    entry(
      10,
      "Date order violations",
      "High",
      "flagged",
      afterCounts.rows,
      `Rows with out-of-order dates: ${beforeCounts.rows} before the date correction, ${afterCounts.rows} after.`,
      { violation_counts: beforeCounts, rows: violationBefore },
      { violation_counts: afterCounts, rows: violationAfter },
    ),
  );

  return { cleanedShipments: rows.map((row) => row.shipment), cleaningReport: report };
}
