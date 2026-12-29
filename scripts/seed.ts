/**
 * Replaces the contents of `shipments` and `cleaning_log` with the cleaned
 * dataset. `enquiries` is not touched.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY: row level security lets the anon key read
 * these tables but not write to them.
 *
 * Run: npx tsx scripts/seed.ts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import * as XLSX from "xlsx";
import { cleanShipmentData, type RawShipmentRow } from "../src/lib/cleaning/pipeline";

const root = path.join(__dirname, "..");
config({ path: path.join(root, ".env.local"), quiet: true });

const BATCH_SIZE = 100;
// PostgREST returns at most `max_rows` (1000 by default) per request.
const PAGE_SIZE = 1000;

function env(name: string): string {
  const value = process.env[name];
  if (!value || value.startsWith("your_")) {
    throw new Error(`${name} is not set in .env.local`);
  }
  return value;
}

function check(step: string, error: { message: string } | null) {
  if (error) throw new Error(`${step}: ${error.message}`);
}

async function main() {
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const supabase = createClient(url, env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Read and clean everything before deleting, so a bad file changes nothing.
  const workbook = XLSX.read(readFileSync(path.join(root, "data", "dataset.xlsx")));
  const sheet = workbook.Sheets.shipments;
  if (!sheet) throw new Error('Sheet "shipments" not found');
  const rawRows = XLSX.utils.sheet_to_json<RawShipmentRow>(sheet, { defval: null });
  const { cleanedShipments, cleaningReport } = cleanShipmentData(rawRows);

  console.log(`Seeding ${new URL(url).host}`);
  check("Clear shipments", (await supabase.from("shipments").delete().gte("id", 0)).error);
  check("Clear cleaning_log", (await supabase.from("cleaning_log").delete().gte("id", 0)).error);

  for (let start = 0; start < cleanedShipments.length; start += BATCH_SIZE) {
    const batch = cleanedShipments.slice(start, start + BATCH_SIZE);
    const { error } = await supabase.from("shipments").insert(batch);
    check(`Insert shipments ${start + 1}-${start + batch.length}`, error);
  }

  // Let the database assign id and created_at.
  const logRows = cleaningReport.map((entry) => ({
    issue_number: entry.issue_number,
    issue_title: entry.issue_title,
    severity: entry.severity,
    description: entry.description,
    rows_affected: entry.rows_affected,
    action_taken: entry.action_taken,
    before_example: entry.before_example,
    after_example: entry.after_example,
  }));
  check("Insert cleaning_log", (await supabase.from("cleaning_log").insert(logRows)).error);

  console.log(`Inserted ${cleanedShipments.length} shipments and ${logRows.length} cleaning log entries, no errors.`);

  // Verify by reading back from the database.
  const count = async (table: "shipments" | "cleaning_log", status?: string) => {
    let query = supabase.from(table).select("*", { count: "exact", head: true });
    if (status) query = query.eq("status", status);
    const result = await query;
    check(`Count ${table}`, result.error);
    return result.count;
  };

  let paise = 0;
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("shipments")
      .select("revenue_inr")
      .neq("status", "Cancelled")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    check("Sum revenue_inr", error);
    if (!data?.length) break;
    for (const row of data) paise += Math.round(Number(row.revenue_inr) * 100);
  }

  console.log("\nVerification");
  console.log(`count(shipments):                    ${await count("shipments")}`);
  console.log(`count(shipments) Cancelled:          ${await count("shipments", "Cancelled")}`);
  console.log(`count(cleaning_log):                 ${await count("cleaning_log")}`);
  console.log(`sum(revenue_inr) excluding Cancelled: ${(paise / 100).toFixed(2)}`);
}

main().catch((error: unknown) => {
  console.error(`Seed failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
