"use client";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { formatIndianCurrency, formatNumber, formatPercent } from "@/lib/formatters";
import type { ShipmentKpis } from "@/lib/aggregations";

export function KpiCards({ kpis }: { kpis: ShipmentKpis }) {
  const cards = [
    {
      label: "Total Shipments",
      value: formatNumber(kpis.totalShipments),
      context: "Excludes cancelled jobs",
    },
    {
      label: "Total Revenue",
      value: formatIndianCurrency(kpis.totalRevenue),
      context: "Converted to INR",
    },
    {
      label: "Gross Profit",
      value: formatIndianCurrency(kpis.grossProfit),
      context: "Revenue minus cost",
    },
    {
      label: "GP Margin",
      value: formatPercent(kpis.gpMargin),
      context: "Gross profit / revenue",
    },
    {
      label: "Avg Revenue/Shipment",
      value: formatIndianCurrency(kpis.avgRevenue),
      context: "Revenue per non-cancelled job",
    },
  ];

  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
    >
      {cards.map((card) => (
        <Card key={card.label} className="gap-2 py-5">
          <CardHeader className="px-5">
            <CardDescription>{card.label}</CardDescription>
          </CardHeader>
          <CardContent className="px-5">
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{card.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{card.context}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
