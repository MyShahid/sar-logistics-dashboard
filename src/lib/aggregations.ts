/** Pure dashboard calculations, shared by the server queries and the browser. */
import { format, parseISO } from "date-fns";
import { ZONE_BRANCH_MAP } from "./constants";
import type { Shipment, ShipmentDirection, TransportMode } from "./types";

/** The shipment columns the dashboard needs; only these reach the browser. */
export type ShipmentRecord = Pick<
  Shipment,
  | "booking_date"
  | "branch"
  | "zone"
  | "mode"
  | "direction"
  | "origin"
  | "destination"
  | "customer"
  | "revenue_inr"
  | "cost_inr"
>;

export interface ShipmentKpis {
  totalShipments: number;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  /** Gross profit as a percentage of revenue. */
  gpMargin: number;
  avgRevenue: number;
}

export function calculateKpis(shipments: ShipmentRecord[]): ShipmentKpis {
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
    totalCost: costPaise / 100,
    grossProfit,
    gpMargin: totalRevenue === 0 ? 0 : (grossProfit / totalRevenue) * 100,
    avgRevenue: totalShipments === 0 ? 0 : totalRevenue / totalShipments,
  };
}

/** Groups shipments by key, summing in paise to avoid floating-point drift. */
function aggregate(shipments: ShipmentRecord[], keyOf: (shipment: ShipmentRecord) => string) {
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

export function revenueByMonth(shipments: ShipmentRecord[]): MonthRevenue[] {
  const groups = aggregate(
    shipments,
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

export function shipmentsByBranch(shipments: ShipmentRecord[]): BranchShipments[] {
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

export function modeDirectionSplit(shipments: ShipmentRecord[]): ModeDirectionSplit {

  function split<Name extends string>(
    names: Name[],
    keyOf: (shipment: ShipmentRecord) => Name,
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

export function topCustomers(shipments: ShipmentRecord[], limit = 10): CustomerRevenue[] {
  return [...aggregate(shipments, (s) => s.customer)]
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

export function marginByZone(shipments: ShipmentRecord[]): ZoneMargin[] {
  const groups = aggregate(shipments, (s) => s.zone);

  // A zone with no shipments has no margin, so it is left out rather than shown as 0%.
  const zones = (Object.keys(ZONE_BRANCH_MAP) as Zone[]).filter((zone) => groups.has(zone));

  return zones.map((zone) => {
    const { revenue = 0, cost = 0 } = groups.get(zone) ?? {};
    return { zone, revenue, cost, gpMargin: revenue ? ((revenue - cost) / revenue) * 100 : 0 };
  });
}

export interface TradeFlow {
  origin: string;
  destination: string;
  mode: TransportMode;
  count: number;
  revenue: number;
}

export function tradeFlows(shipments: ShipmentRecord[]): TradeFlow[] {
  return [...aggregate(shipments, (s) => `${s.origin}|${s.destination}|${s.mode}`)]
    .map(([key, { count, revenue }]) => {
      const [origin, destination, mode] = key.split("|");
      return { origin, destination, mode: mode as TransportMode, count, revenue };
    })
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue);
}
