"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCrore, formatExactCurrency } from "@/lib/formatters";
import type { CustomerRevenue } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";

const config = { revenue: { label: "Revenue", color: "var(--primary)" } } satisfies ChartConfig;

export function TopCustomers({ data }: { data: CustomerRevenue[] }) {
  return (
    <ChartCard title="Top 10 Customers" description="By revenue from non-cancelled shipments">
      <ChartContainer config={config} className="aspect-auto h-96 w-full">
        <BarChart accessibilityLayer data={data} layout="vertical" margin={{ right: 64 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="customer"
            width={132}
            interval={0}
            tickLine={false}
            axisLine={false}
            // The tooltip shows the full legal name.
            tickFormatter={(name: string) => name.replace(/ Pvt Ltd$/, "")}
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
          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[0, 4, 4, 0]}>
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
