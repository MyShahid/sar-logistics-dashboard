"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { Card } from "@/components/ui/card";
import {
  calculateKpis,
  marginByZone,
  modeDirectionSplit,
  revenueByMonth,
  shipmentsByBranch,
  topCustomers,
  tradeFlows,
  type ShipmentRecord,
} from "@/lib/aggregations";
import { applyFilters, EMPTY_FILTERS, type ShipmentFilters } from "@/lib/filters";
import { Filters } from "./filters";
import { KpiCards } from "./kpi-cards";
import { MarginByZone } from "./margin-by-zone";
import { ModeDirectionSplit } from "./mode-direction-split";
import { RevenueByMonth } from "./revenue-by-month";
import { ShipmentsByBranch } from "./shipments-by-branch";
import { TopCustomers } from "./top-customers";
import { TradeLaneMap } from "./trade-lane-map";

function describePeriod(filters: ShipmentFilters): string {
  const day = (iso: string) => format(parseISO(iso), "d MMM yyyy");
  if (filters.from && filters.to) return `${day(filters.from)} – ${day(filters.to)}`;
  if (filters.from) return `From ${day(filters.from)}`;
  if (filters.to) return `Up to ${day(filters.to)}`;
  return "All time";
}

/** Holds the filter state and recalculates everything from the full dataset. */
export function DashboardView({ shipments }: { shipments: ShipmentRecord[] }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const dateRange = useMemo(() => {
    const dates = shipments.map((s) => s.booking_date).sort();
    return { min: dates[0] ?? "", max: dates.at(-1) ?? "" };
  }, [shipments]);

  const companyMargin = useMemo(() => calculateKpis(shipments).gpMargin, [shipments]);

  const data = useMemo(() => {
    const filtered = applyFilters(shipments, filters);
    return {
      kpis: calculateKpis(filtered),
      flows: tradeFlows(filtered),
      byMonth: revenueByMonth(filtered),
      byBranch: shipmentsByBranch(filtered),
      split: modeDirectionSplit(filtered),
      customers: topCustomers(filtered),
      byZone: marginByZone(filtered),
    };
  }, [shipments, filters]);

  return (
    <>
      <Filters filters={filters} onChange={setFilters} dateRange={dateRange} />
      <KpiCards kpis={data.kpis} period={describePeriod(filters)} />

      {data.kpis.totalShipments === 0 ? (
        <Card className="items-center py-16 text-sm text-muted-foreground">
          No shipments match these filters.
        </Card>
      ) : (
        <>
          <TradeLaneMap flows={data.flows} mode={filters.mode} />
          <RevenueByMonth data={data.byMonth} />

          {/* min-w-0 lets charts shrink inside grid columns. */}
          <section aria-label="Breakdowns" className="grid grid-cols-1 gap-4 *:min-w-0 xl:grid-cols-2">
            <ShipmentsByBranch data={data.byBranch} />
            <ModeDirectionSplit data={data.split} />
            <TopCustomers data={data.customers} />
            <MarginByZone data={data.byZone} average={companyMargin} />
          </section>
        </>
      )}
    </>
  );
}
