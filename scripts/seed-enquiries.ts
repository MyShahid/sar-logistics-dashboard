/**
 * Replaces everything in `enquiries` with 15 sample enquiries. Enquiries added
 * or edited through the app are lost. Other tables are not touched.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY, and migration 004 applied.
 *
 * Run: npx tsx scripts/seed-enquiries.ts
 */
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import type { Enquiry } from "../src/lib/types";

config({ path: path.join(__dirname, "..", ".env.local"), quiet: true });

const LAKH = 100_000;

type Seed = [
  date: string,
  customer: string,
  email: string,
  source: Enquiry["source"],
  mode: Enquiry["mode"],
  origin: string,
  destination: string,
  cargo: string,
  lakhs: number,
  stage: Enquiry["stage"],
  salesperson: string,
  notes: string | null,
];

const SEEDS: Seed[] = [
  ["2026-12-28", "Aravalli Motor Components", "logistics@aravallimotor.example", "Website", "Sea", "Mundra", "Hamburg", "Auto parts", 42, "New", "Amit Patel", "Needs two 40ft containers a month from February."],
  ["2026-12-26", "Narmada Lifesciences", "exports@narmadalife.example", "Referral", "Air", "Ahmedabad", "Frankfurt", "Pharmaceuticals", 18.5, "New", "Priya Nair", "Temperature controlled, 2-8°C."],
  ["2026-12-23", "Deccan Loomworks", "purchase@deccanloom.example", "Trade Show", "Sea", "Chennai", "Felixstowe", "Textiles", 9, "New", "Sneha Iyer", null],
  ["2026-12-21", "Konark Circuit Systems", "scm@konarkcircuit.example", "Cold Call", "Air", "Shanghai", "Bengaluru", "Electronics", 27, "Contacted", "Karan Mehta", null],
  ["2026-12-18", "Sahyadri Specialty Chemicals", "shipping@sahyadrichem.example", "Website", "Sea", "Nhava Sheva", "Rotterdam", "Chemicals", 64, "Contacted", "Rohan Joshi", "IMO class 3. MSDS requested, not yet received."],
  ["2026-12-15", "Vindhya Drivetrain Ltd", "imports@vindhyadrive.example", "Existing Client", "Sea", "Busan", "Chennai", "Auto parts", 5, "Contacted", "Kavya Reddy", null],
  ["2026-12-14", "Malabar Weaves", "orders@malabarweaves.example", "Referral", "Sea", "Kochi", "Jebel Ali", "Textiles", 12.75, "Quoted", "Meera Pillai", "Quote valid until 15 January."],
  ["2026-12-10", "Himgiri Biotech", "supply@himgiribio.example", "Trade Show", "Air", "Delhi", "New York", "Pharmaceuticals", 86, "Quoted", "Anjali Bose", "Comparing against one other forwarder."],
  ["2026-12-07", "Sundarban Devices", "ops@sundarbandevices.example", "Website", "Air", "Hong Kong", "Kolkata", "Electronics", 33, "Quoted", "Divya Sen", null],
  ["2026-12-02", "Kutch Alkali Works", "dispatch@kutchalkali.example", "Existing Client", "Sea", "Mundra", "Ho Chi Minh City", "Chemicals", 200, "Won", "Amit Patel", "Annual contract, shipments start in January."],
  ["2026-11-27", "Godavari Forgings", "exports@godavariforge.example", "Referral", "Sea", "Nhava Sheva", "Los Angeles", "Auto parts", 115, "Won", "Vikas Gupta", null],
  ["2026-11-19", "Charminar Formulations", "logistics@charminarform.example", "Existing Client", "Air", "Bengaluru", "London", "Pharmaceuticals", 48, "Won", "Kavya Reddy", "Booked on the Thursday flight."],
  ["2026-11-16", "Thar Handloom Collective", "accounts@tharhandloom.example", "Cold Call", "Sea", "Mundra", "New York", "Textiles", 7.5, "Lost", "Gaurav Agarwal", "Lost on price."],
  ["2026-11-09", "Chilika Sensor Labs", "procurement@chilikasensor.example", "Website", "Air", "Singapore", "Chennai", "Electronics", 15, "Lost", "Sneha Iyer", null],
  ["2026-11-04", "Brahmaputra Agrochem", "trade@brahmaputraagro.example", "Trade Show", "Sea", "Kolkata", "Singapore", "Chemicals", 22, "Lost", "Sanjay Kulkarni", "Customer postponed the shipment to next season."],
];

function env(name: string): string {
  const value = process.env[name];
  if (!value || value.startsWith("your_")) {
    throw new Error(`${name} is not set in .env.local`);
  }
  return value;
}

async function main() {
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const supabase = createClient(url, env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const rows = SEEDS.map(
    ([date, customer_name, contact_email, source, mode, origin, destination, cargo_type, lakhs, stage, salesperson, notes]) => ({
      date,
      customer_name,
      contact_email,
      source,
      mode,
      origin,
      destination,
      cargo_type,
      estimated_value: Math.round(lakhs * LAKH),
      stage,
      salesperson,
      notes,
      // The app lists newest first, so follow the enquiry date.
      created_at: `${date}T10:00:00+05:30`,
    }),
  );

  console.log(`Seeding ${new URL(url).host}`);
  // Insert before clearing, so a rejected insert leaves the old rows in place.
  const inserted = await supabase.from("enquiries").insert(rows).select("id");
  if (inserted.error) throw new Error(`Insert enquiries: ${inserted.error.message}`);

  const ids = inserted.data.map((row) => row.id).join(",");
  const cleared = await supabase.from("enquiries").delete().not("id", "in", `(${ids})`);
  if (cleared.error) throw new Error(`Clear old enquiries: ${cleared.error.message}`);

  console.log(`Inserted ${rows.length} enquiries.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
