import { createClient } from "./supabase/server";
import type { Shipment } from "./types";

// Supabase returns at most `max_rows` (1000 by default) per request.
const PAGE_SIZE = 1000;

/** Every shipment except cancelled ones, which are excluded from all KPIs. */
export async function getActiveShipments(): Promise<Shipment[]> {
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
}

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
