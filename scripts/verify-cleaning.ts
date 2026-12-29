import { readFileSync } from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { cleanShipmentData, type RawShipmentRow } from "../src/lib/cleaning";

const file = path.join(__dirname, "..", "public", "dataset.xlsx");
const workbook = XLSX.read(readFileSync(file));
const sheet = workbook.Sheets.shipments;
if (!sheet) throw new Error('Sheet "shipments" not found');

const rawRows = XLSX.utils.sheet_to_json<RawShipmentRow>(sheet, { defval: null });
const { cleanedShipments, cleaningReport } = cleanShipmentData(rawRows);

console.log(`Rows in:      ${rawRows.length}`);
console.log(`Rows out:     ${cleanedShipments.length}`);
console.log(`Rows removed: ${rawRows.length - cleanedShipments.length}\n`);

console.table(
  cleaningReport.map((e) => ({
    "#": e.issue_number,
    issue: e.issue_title,
    found: e.rows_affected,
    fixed: e.action_taken === "flagged" ? 0 : e.rows_affected,
    action: e.action_taken,
  })),
);
for (const e of cleaningReport) console.log(`${e.issue_number}. ${e.description}`);

const dateOrder = cleaningReport[9];
console.log("\nDate order before:", (dateOrder.before_example as { violation_counts: object }).violation_counts);
console.log("Date order after: ", (dateOrder.after_example as { violation_counts: object }).violation_counts);

const active = cleanedShipments.filter((s) => s.status !== "Cancelled");
// Sum in paise to avoid floating-point drift.
const sum = (key: "revenue_inr" | "cost_inr") =>
  active.reduce((total, s) => total + Math.round(s[key] * 100), 0) / 100;
const revenue = sum("revenue_inr");
const cost = sum("cost_inr");
const profit = revenue - cost;
const inr = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

console.log(`\nNon-cancelled shipments: ${active.length}`);
console.log(`Total revenue (INR):     ${inr(revenue)}`);
console.log(`Total cost (INR):        ${inr(cost)}`);
console.log(`Gross profit (INR):      ${inr(profit)}`);
console.log(`GP%:                     ${((profit / revenue) * 100).toFixed(2)}%`);
