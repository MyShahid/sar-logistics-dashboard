"use client";

import { Label, Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { formatNumber, formatPercent } from "@/lib/formatters";
import type { ModeDirectionSplit as Split, SplitSlice } from "@/lib/aggregations";
import { ChartCard, TooltipRow } from "./chart-card";
import { DIRECTION_COLORS, MODE_COLORS } from "./chart-colors";

function Donut({
  title,
  data,
  colors,
}: {
  title: string;
  data: SplitSlice<string>[];
  colors: Record<string, string>;
}) {
  const slices = data.map((slice) => ({ ...slice, fill: colors[slice.name] }));
  const total = data.reduce((sum, slice) => sum + slice.count, 0);

  return (
    <div>
      <h3 className="text-center text-sm font-medium">{title}</h3>
      <ChartContainer config={{}} className="mx-auto aspect-square h-48">
        <PieChart accessibilityLayer>
          <ChartTooltip
            content={
              <ChartTooltipContent
                hideLabel
                formatter={(value, name, item) => (
                  <TooltipRow
                    color={item.payload.fill}
                    label={String(name)}
                    value={`${formatNumber(Number(value))} (${formatPercent(item.payload.percent)})`}
                  />
                )}
              />
            }
          />
          <Pie data={slices} dataKey="count" nameKey="name" innerRadius="60%" stroke="var(--card)" strokeWidth={2}>
            <Label
              content={({ viewBox }) => {
                const { cx, cy } = viewBox as { cx: number; cy: number };
                return (
                  <text x={cx} y={cy} textAnchor="middle">
                    <tspan x={cx} dy="0" className="fill-foreground text-2xl font-bold">
                      {formatNumber(total)}
                    </tspan>
                    <tspan x={cx} dy="1.4em" className="fill-muted-foreground text-xs">
                      shipments
                    </tspan>
                  </text>
                );
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className="space-y-1 text-sm">
        {slices.map((slice) => (
          <li key={slice.name} className="flex items-center justify-center gap-2">
            <span className="size-2.5 rounded-[2px]" style={{ background: slice.fill }} />
            <span>{slice.name}</span>
            <span className="text-muted-foreground tabular-nums">
              {formatNumber(slice.count)} · {formatPercent(slice.percent)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ModeDirectionSplit({ data }: { data: Split }) {
  return (
    <ChartCard title="Mode and Direction" description="Share of non-cancelled shipments">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Donut title="Sea vs Air" data={data.mode} colors={MODE_COLORS} />
        <Donut title="Import vs Export" data={data.direction} colors={DIRECTION_COLORS} />
      </div>
    </ChartCard>
  );
}
