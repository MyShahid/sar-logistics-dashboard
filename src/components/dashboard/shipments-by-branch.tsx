"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatNumber } from "@/lib/formatters";
import type { BranchShipments, Zone } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";
import { ZONE_COLORS } from "./chart-colors";

const config = { count: { label: "Shipments" } } satisfies ChartConfig;

const ROW_HEIGHT = 30;

export function ShipmentsByBranch({ data }: { data: BranchShipments[] }) {
  // One scale for every zone, so bar lengths compare across groups.
  const max = Math.max(0, ...data.map((row) => row.count));
  const zones = (Object.keys(ZONE_COLORS) as Zone[])
    .map((zone) => ({
      zone,
      rows: data.filter((row) => row.zone === zone).map((row) => ({ ...row, fill: ZONE_COLORS[zone] })),
    }))
    .filter(({ rows }) => rows.length > 0);

  return (
    <ChartCard title="Shipments by Branch" description="Non-cancelled shipments, grouped by zone">
      <div className="space-y-3">
        {zones.map(({ zone, rows }) => (
          <div key={zone}>
            <h3 className="mb-1 flex items-center gap-2 border-b pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <span aria-hidden className="size-2 rounded-full" style={{ background: ZONE_COLORS[zone] }} />
              {zone}
            </h3>
            <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rows.length * ROW_HEIGHT }}>
              <BarChart accessibilityLayer data={rows} layout="vertical" margin={{ top: 0, bottom: 0, right: 36 }}>
                <XAxis type="number" domain={[0, max]} hide />
                <YAxis type="category" dataKey="branch" width={96} interval={0} tickLine={false} axisLine={false} />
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
          </div>
        ))}
      </div>
    </ChartCard>
  );
}
