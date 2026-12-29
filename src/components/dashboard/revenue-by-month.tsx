"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCrore, formatExactCurrency } from "@/lib/formatters";
import type { MonthRevenue } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";
import { MODE_COLORS } from "./chart-colors";

const config = {
  Sea: { label: "Sea", color: MODE_COLORS.Sea },
  Air: { label: "Air", color: MODE_COLORS.Air },
} satisfies ChartConfig;

export function RevenueByMonth({ data }: { data: MonthRevenue[] }) {
  // Only the top segment of a stack is rounded, which is Sea when there is no Air.
  const hasAir = data.some((row) => row.Air > 0);

  return (
    <ChartCard title="Revenue by Month" description="By booking date, split by mode (₹ Cr)">
      <ChartContainer config={config} className="aspect-auto h-80 w-full">
        <BarChart accessibilityLayer data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis
            width={72}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCrore(value, 1)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => (
                  <TooltipRow
                    color={MODE_COLORS[name as keyof typeof MODE_COLORS]}
                    label={String(name)}
                    value={formatExactCurrency(Number(value))}
                  />
                )}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          {/* The white stroke leaves a gap between stacked segments. */}
          <Bar dataKey="Sea" stackId="mode" fill="var(--color-Sea)" stroke="var(--card)" strokeWidth={2} maxBarSize={72} radius={hasAir ? 0 : [4, 4, 0, 0]} />
          <Bar dataKey="Air" stackId="mode" fill="var(--color-Air)" stroke="var(--card)" strokeWidth={2} maxBarSize={72} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">View as table</summary>
        <table className="mt-2 w-full max-w-md text-right tabular-nums">
          <thead className="text-muted-foreground">
            <tr>
              <th scope="col" className="text-left font-medium">Month</th>
              <th scope="col" className="font-medium">Sea</th>
              <th scope="col" className="font-medium">Air</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.month}>
                <th scope="row" className="text-left font-normal">{row.month}</th>
                <td>{formatCrore(row.Sea)}</td>
                <td>{formatCrore(row.Air)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </ChartCard>
  );
}
