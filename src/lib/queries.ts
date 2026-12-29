import { format, parseISO } from "date-fns";
import { cache } from "react";
import { ZONE_BRANCH_MAP } from "./constants";
import { createClient } from "./supabase/server";
import type { Shipment, ShipmentDirection, TransportMode } from "./types";

// Supabase returns at most `max_rows` (1000 by default) per request.
const PAGE_SIZE = 1000;

/**
 * Every shipment except cancelled ones, which are excluded from all KPIs and
 * charts. Cached so one page render reads the table only once.
 */
export const getActiveShipments = cache(async (): Promise<Shipment[]> => {
  const supabase = await createClient();
  const shipments: Shipment[] = [];

  // Advance by the rows actually returned, in case the server cap is lower.
  for (;;) {
    const { data, error } = await supabase
      .from("shipments")
      .select("*")
      .neq("status", "Cancelled")
      .order("id")
      .range(shipments.length, shipments.length + PAGE_SIZE - 1);

    if (error) throw new Error(`Failed to load shipments: ${error.message}`);
    if (data.length === 0) return shipments;
    shipments.push(...(data as Shipment[]));
  }
});

export interface ShipmentKpis {
  totalShipments: number;
  totalRevenue: number;
  grossProfit: number;
  /** Gross profit as a percentage of revenue. */
  gpMargin: number;
  avgRevenue: number;
}

export function calculateKpis(shipments: Shipment[]): ShipmentKpis {
  // Sum in paise to avoid floating-point drift.
  let revenuePaise = 0;
  let costPaise = 0;
  for (const shipment of shipments) {
    revenuePaise += Math.round(shipment.revenue_inr * 100);
    costPaise += Math.round(shipment.cost_inr * 100);
  }

  const totalShipments = shipments.length;
  const totalRevenue = revenuePaise / 100;
  const grossProfit = (revenuePaise - costPaise) / 100;

  return {
    totalShipments,
    totalRevenue,
    grossProfit,
    gpMargin: totalRevenue === 0 ? 0 : (grossProfit / totalRevenue) * 100,
    avgRevenue: totalShipments === 0 ? 0 : totalRevenue / totalShipments,
  };
}

/** Groups shipments by key, summing in paise to avoid floating-point drift. */
function aggregate(shipments: Shipment[], keyOf: (shipment: Shipment) => string) {
  const groups = new Map<string, { count: number; revenue: number; cost: number }>();
  for (const shipment of shipments) {
    const key = keyOf(shipment);
    const group = groups.get(key) ?? { count: 0, revenue: 0, cost: 0 };
    group.count++;
    group.revenue += Math.round(shipment.revenue_inr * 100);
    group.cost += Math.round(shipment.cost_inr * 100);
    groups.set(key, group);
  }
  return new Map(
    [...groups].map(([key, g]) => [
      key,
      { count: g.count, revenue: g.revenue / 100, cost: g.cost / 100 },
    ]),
  );
}

export type Zone = keyof typeof ZONE_BRANCH_MAP;

export interface MonthRevenue {
  /** e.g. "Sep 26" */
  month: string;
  Sea: number;
  Air: number;
}

export async function getRevenueByMonth(): Promise<MonthRevenue[]> {
  const groups = aggregate(
    await getActiveShipments(),
    (s) => `${s.booking_date.slice(0, 7)}|${s.mode}`,
  );
  const months = [...new Set([...groups.keys()].map((key) => key.split("|")[0]))].sort();

  return months.map((month) => ({
    month: format(parseISO(`${month}-01`), "MMM yy"),
    Sea: groups.get(`${month}|Sea`)?.revenue ?? 0,
    Air: groups.get(`${month}|Air`)?.revenue ?? 0,
  }));
}

export interface BranchShipments {
  branch: string;
  zone: Zone;
  count: number;
}

export async function getShipmentsByBranch(): Promise<BranchShipments[]> {
  const shipments = await getActiveShipments();
  const zones = new Map(shipments.map((s) => [s.branch, s.zone as Zone]));

  return [...aggregate(shipments, (s) => s.branch)]
    .map(([branch, { count }]) => ({ branch, zone: zones.get(branch)!, count }))
    .sort((a, b) => b.count - a.count || a.branch.localeCompare(b.branch));
}

export interface SplitSlice<Name extends string> {
  name: Name;
  count: number;
  percent: number;
}

export interface ModeDirectionSplit {
  mode: SplitSlice<TransportMode>[];
  direction: SplitSlice<ShipmentDirection>[];
}

export async function getModeDirectionSplit(): Promise<ModeDirectionSplit> {
  const shipments = await getActiveShipments();

  function split<Name extends string>(
    names: Name[],
    keyOf: (shipment: Shipment) => Name,
  ): SplitSlice<Name>[] {
    const groups = aggregate(shipments, keyOf);
    return names.map((name) => {
      const count = groups.get(name)?.count ?? 0;
      return { name, count, percent: shipments.length ? (count / shipments.length) * 100 : 0 };
    });
  }

  return {
    mode: split<TransportMode>(["Sea", "Air"], (s) => s.mode),
    direction: split<ShipmentDirection>(["Import", "Export"], (s) => s.direction),
  };
}

export interface CustomerRevenue {
  customer: string;
  revenue: number;
}

export async function getTopCustomers(limit = 10): Promise<CustomerRevenue[]> {
  return [...aggregate(await getActiveShipments(), (s) => s.customer)]
    .map(([customer, { revenue }]) => ({ customer, revenue }))
    .sort((a, b) => b.revenue - a.revenue || a.customer.localeCompare(b.customer))
    .slice(0, limit);
}

export interface ZoneMargin {
  zone: Zone;
  revenue: number;
  cost: number;
  gpMargin: number;
}

export async function getMarginByZone(): Promise<ZoneMargin[]> {
  const groups = aggregate(await getActiveShipments(), (s) => s.zone);

  return (Object.keys(ZONE_BRANCH_MAP) as Zone[]).map((zone) => {
    const { revenue = 0, cost = 0 } = groups.get(zone) ?? {};
    return { zone, revenue, cost, gpMargin: revenue ? ((revenue - cost) / revenue) * 100 : 0 };
  });
}
