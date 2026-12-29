"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatNumber } from "@/lib/formatters";
import type { BranchShipments } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";
import { ZONE_COLORS } from "./chart-colors";

const config = { count: { label: "Shipments" } } satisfies ChartConfig;

export function ShipmentsByBranch({ data }: { data: BranchShipments[] }) {
  const rows = data.map((row) => ({
    ...row,
    name: `${row.branch} · ${row.zone}`,
    fill: ZONE_COLORS[row.zone],
  }));

  return (
    <ChartCard title="Shipments by Branch" description="Non-cancelled shipments, colored by zone">
      <ul className="mb-3 flex flex-wrap gap-4 text-xs">
        {Object.entries(ZONE_COLORS).map(([zone, color]) => (
          <li key={zone} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[2px]" style={{ background: color }} />
            {zone}
          </li>
        ))}
      </ul>
      <ChartContainer config={config} className="aspect-auto h-96 w-full">
        <BarChart accessibilityLayer data={rows} layout="vertical" margin={{ right: 36 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={132} interval={0} tickLine={false} axisLine={false} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, _name, item) => (
                  <TooltipRow color={item.payload.fill} label="Shipments" value={formatNumber(Number(value))} />
                )}
              />
            }
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            <LabelList dataKey="count" position="right" className="fill-foreground" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
