"use client";

import { useId } from "react";
import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCrore, formatExactCurrency } from "@/lib/formatters";
import type { CustomerRevenue } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";

const config = { revenue: { label: "Revenue", color: "var(--chart-1)" } } satisfies ChartConfig;

export function TopCustomers({ data }: { data: CustomerRevenue[] }) {
  const gradient = `customers-${useId().replace(/:/g, "")}`;

  return (
    <ChartCard title="Top 10 Customers" description="By revenue from non-cancelled shipments">
      <ChartContainer config={config} className="aspect-auto h-[28rem] w-full">
        <BarChart accessibilityLayer data={data} layout="vertical" margin={{ right: 56 }}>
          <defs>
            <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--color-revenue)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--color-revenue)" />
            </linearGradient>
          </defs>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="customer"
            width={150}
            interval={0}
            tickLine={false}
            axisLine={false}
            // The tooltip shows the full legal name.
            tickFormatter={(name: string, index: number) => `#${index + 1} ${name.replace(/ Pvt Ltd$/, "")}`}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => (
                  <TooltipRow label="Revenue" value={formatExactCurrency(Number(value))} />
                )}
              />
            }
          />
          <Bar dataKey="revenue" fill={`url(#${gradient})`} radius={[0, 4, 4, 0]}>
            <LabelList
              dataKey="revenue"
              position="right"
              className="fill-foreground"
              formatter={(value) => formatCrore(Number(value))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
