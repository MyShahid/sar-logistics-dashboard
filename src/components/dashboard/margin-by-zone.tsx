"use client";

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatExactCurrency, formatPercent } from "@/lib/formatters";
import type { ZoneMargin } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";
import { ZONE_COLORS } from "./chart-colors";

const config = { gpMargin: { label: "GP%" } } satisfies ChartConfig;

export function MarginByZone({ data }: { data: ZoneMargin[] }) {
  const rows = data.map((row) => ({ ...row, fill: ZONE_COLORS[row.zone] }));

  return (
    <ChartCard title="GP Margin by Zone" description="Gross profit as a share of revenue">
      <ChartContainer config={config} className="aspect-auto h-96 w-full">
        <BarChart accessibilityLayer data={rows} margin={{ top: 24 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="zone" tickLine={false} axisLine={false} />
          <YAxis width={40} tickLine={false} axisLine={false} tickFormatter={(value: number) => `${value}%`} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(_value, _name, item) => (
                  <div className="grid w-full gap-1">
                    <TooltipRow color={item.payload.fill} label="GP%" value={formatPercent(item.payload.gpMargin)} />
                    <TooltipRow label="Revenue" value={formatExactCurrency(item.payload.revenue)} />
                    <TooltipRow label="Cost" value={formatExactCurrency(item.payload.cost)} />
                  </div>
                )}
              />
            }
          />
          <Bar dataKey="gpMargin" radius={[4, 4, 0, 0]} maxBarSize={72}>
            <LabelList
              dataKey="gpMargin"
              position="top"
              className="fill-foreground"
              formatter={(value) => formatPercent(Number(value))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
