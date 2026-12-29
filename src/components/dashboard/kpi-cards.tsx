"use client";

import { Calculator, Package, Percent, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatIndianCurrency, formatNumber, formatPercent } from "@/lib/formatters";
import type { ShipmentKpis } from "@/lib/aggregations";
import { cn } from "@/lib/utils";

export function KpiCards({ kpis, period }: { kpis: ShipmentKpis; /** The reporting window. */ period: string }) {
  const cards = [
    {
      label: "Total Revenue",
      value: formatIndianCurrency(kpis.totalRevenue),
      context: "Converted to INR",
      icon: TrendingUp,
      accent: "border-l-success",
      iconColor: "text-success",
      hero: true,
    },
    {
      label: "Total Shipments",
      value: formatNumber(kpis.totalShipments),
      context: "Excludes cancelled jobs",
      icon: Package,
      accent: "border-l-primary",
      iconColor: "text-primary",
    },
    {
      label: "Total Cost",
      value: formatIndianCurrency(kpis.totalCost),
      context: "Converted to INR",
      icon: TrendingDown,
      accent: "border-l-destructive",
      iconColor: "text-destructive",
    },
    {
      label: "Gross Profit",
      value: formatIndianCurrency(kpis.grossProfit),
      context: "Revenue minus cost",
      icon: PiggyBank,
      accent: "border-l-chart-3",
      iconColor: "text-chart-3",
    },
    {
      label: "GP Margin",
      value: formatPercent(kpis.gpMargin),
      context: "Gross profit / revenue",
      icon: Percent,
      accent: "border-l-warning",
      iconColor: "text-warning",
    },
    {
      label: "Avg Revenue/Shipment",
      value: formatIndianCurrency(kpis.avgRevenue),
      context: "Revenue per non-cancelled job",
      icon: Calculator,
      accent: "border-l-chart-4",
      iconColor: "text-chart-4",
      wide: true,
    },
  ];

  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map(({ icon: Icon, ...card }) => (
        <Card
          key={card.label}
          className={cn("justify-between gap-3 border-l-4 p-6", card.accent, (card.hero || card.wide) && "sm:col-span-2")}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <Icon aria-hidden className={cn("size-5 shrink-0", card.iconColor)} />
          </div>
          <p className={cn("font-bold tracking-tight tabular-nums", card.hero ? "text-4xl sm:text-5xl" : "text-4xl")}>
            {card.value}
          </p>
          <p className="text-xs text-muted-foreground">
            {card.context} · {period}
          </p>
        </Card>
      ))}
    </section>
  );
}
