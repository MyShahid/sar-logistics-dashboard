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
import { formatNumber } from "@/lib/formatters";
import type { ReportData } from "@/lib/report-data";

const config = {
  stored: { label: "Before cleaning", color: "var(--chart-2)" },
  corrected: { label: "After cleaning", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function MonthDistributionChart({ data }: { data: ReportData["months"] }) {
  const totals = data.reduce(
    (sum, row) => ({ stored: sum.stored + row.stored, corrected: sum.corrected + row.corrected }),
    { stored: 0, corrected: 0 },
  );

  return (
    <figure>
      <figcaption className="mb-2 text-sm font-medium">
        Booking dates by month, all raw rows (2026)
      </figcaption>
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <BarChart accessibilityLayer data={data} barGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis width={36} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="stored" fill="var(--color-stored)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="corrected" fill="var(--color-corrected)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted-foreground">View as table</summary>
        <table className="mt-2 w-full max-w-md tabular-nums">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-2 py-1.5 text-left font-medium">Month</th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">Before cleaning</th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">After cleaning</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.month} className="border-b transition-colors hover:bg-muted/50">
                <th scope="row" className="px-2 py-1.5 text-left font-normal">{row.month}</th>
                <td className="px-2 py-1.5 text-right">{formatNumber(row.stored)}</td>
                <td className="px-2 py-1.5 text-right">{formatNumber(row.corrected)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="font-bold">
            <tr className="transition-colors hover:bg-muted/50">
              <th scope="row" className="px-2 py-1.5 text-left">Total</th>
              <td className="px-2 py-1.5 text-right">{formatNumber(totals.stored)}</td>
              <td className="px-2 py-1.5 text-right">{formatNumber(totals.corrected)}</td>
            </tr>
          </tfoot>
        </table>
      </details>
    </figure>
  );
}
