"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatExactCurrency, formatPercent } from "@/lib/formatters";
import type { ZoneMargin } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";
import { ZONE_COLORS } from "./chart-colors";

const config = { gpMargin: { label: "GP%" } } satisfies ChartConfig;

export function MarginByZone({ data, average }: {
  data: ZoneMargin[];
  /** GP% across all shipments, ignoring filters. */
  average: number;
}) {
  const rows = data.map((row) => ({ ...row, fill: ZONE_COLORS[row.zone] }));

  return (
    <ChartCard title="GP Margin by Zone" description="Gross profit as a share of revenue">
      <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden className="w-6 border-t-2 border-dashed border-foreground" />
        Company average {formatPercent(average)}
      </p>
      <ChartContainer config={config} className="aspect-auto h-96 w-full">
        <BarChart accessibilityLayer data={rows} margin={{ top: 24 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="zone" tickLine={false} axisLine={false} />
          <YAxis
            width={40}
            tickLine={false}
            axisLine={false}
            // Keeps the average line in view when a filter leaves only low margins.
            domain={[(min: number) => Math.min(0, min), (max: number) => Math.ceil(Math.max(max, average) / 4) * 4]}
            tickFormatter={(value: number) => `${value}%`}
          />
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
              // Clears the average line for a bar that stops just short of it.
              offset={10}
              // The outline keeps the average line from striking through a value.
              className="fill-foreground stroke-card stroke-[4px] [paint-order:stroke]"
              formatter={(value) => formatPercent(Number(value))}
            />
          </Bar>
          <ReferenceLine y={average} stroke="var(--foreground)" strokeDasharray="6 4" />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
