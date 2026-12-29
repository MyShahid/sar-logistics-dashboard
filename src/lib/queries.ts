import { cache } from "react";
import { createClient } from "./supabase/server";
import * as aggregations from "./aggregations";
import { applyFilters, EMPTY_FILTERS, type ShipmentFilters } from "./filters";
import type { CleaningLogEntry, Shipment } from "./types";

// Supabase returns at most `max_rows` (1000 by default) per request.
const PAGE_SIZE = 1000;

/**
 * Every shipment except cancelled ones, which are excluded from all KPIs and
 * charts. Cached so one page render reads the table only once.
 */
const fetchActiveShipments = cache(async (): Promise<Shipment[]> => {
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

export async function getActiveShipments(filters: ShipmentFilters = EMPTY_FILTERS) {
  return applyFilters(await fetchActiveShipments(), filters);
}

/** The full dataset, trimmed to what the dashboard filters in the browser. */
export async function getDashboardShipments(): Promise<aggregations.ShipmentRecord[]> {
  return (await getActiveShipments()).map((s) => ({
    booking_date: s.booking_date,
    branch: s.branch,
    zone: s.zone,
    mode: s.mode,
    direction: s.direction,
    origin: s.origin,
    destination: s.destination,
    customer: s.customer,
    revenue_inr: s.revenue_inr,
    cost_inr: s.cost_inr,
  }));
}

export async function getRevenueByMonth(filters?: ShipmentFilters) {
  return aggregations.revenueByMonth(await getActiveShipments(filters));
}

export async function getShipmentsByBranch(filters?: ShipmentFilters) {
  return aggregations.shipmentsByBranch(await getActiveShipments(filters));
}

export async function getModeDirectionSplit(filters?: ShipmentFilters) {
  return aggregations.modeDirectionSplit(await getActiveShipments(filters));
}

export async function getTopCustomers(limit = 10, filters?: ShipmentFilters) {
  return aggregations.topCustomers(await getActiveShipments(filters), limit);
}

export async function getMarginByZone(filters?: ShipmentFilters) {
  return aggregations.marginByZone(await getActiveShipments(filters));
}

export async function getTradeFlows(filters?: ShipmentFilters) {
  return aggregations.tradeFlows(await getActiveShipments(filters));
}

export async function getCleaningLog(): Promise<CleaningLogEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("cleaning_log").select("*").order("issue_number");
  if (error) throw new Error(`Failed to load cleaning log: ${error.message}`);
  return data as CleaningLogEntry[];
}
