import { AlertTriangle, CheckCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianCurrency, formatNumber } from "@/lib/formatters";
import type { ReportData } from "@/lib/report-data";

export function ImpactSummary({ data, affected }: {
  data: ReportData;
  /** Rows affected, by issue number, from the cleaning log. */
  affected: Record<number, number>;
}) {
  const dates = data.columns.reduce((sum, c) => sum + c.swapped, 0);
  const { revenue } = data;

  const stages = [
    { label: "Raw file, currencies converted", value: revenue.allRows, change: null },
    { label: "Duplicates removed", value: revenue.deduplicated, change: revenue.deduplicated - revenue.allRows },
    { label: "Cancelled jobs excluded (reported figure)", value: revenue.clean, change: revenue.clean - revenue.deduplicated },
  ];

  const cards = [
    { label: "Date accuracy", value: formatNumber(dates), context: `dates corrected across ${formatNumber(affected[1] ?? 0)} rows` },
    { label: "Name consistency", value: formatNumber(affected[3] ?? 0), context: `rows normalized from ${data.nameSpellings} spelling variants` },
    {
      label: "Zone accuracy",
      value: formatNumber(affected[4] ?? 0),
      context: `misassigned rows corrected (${data.zoneErrorsInSource} in source, duplicates removed first)`,
    },
  ];

  return (
    <section aria-labelledby="impact" className="space-y-4">
      <h2 id="impact" className="text-xl font-semibold">Impact on the numbers</h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {stages.map((stage) => (
          <Card key={stage.label} className="gap-2 py-5">
            <CardHeader className="px-5">
              <CardDescription className="flex items-center gap-2">
                <TrendingUp aria-hidden className="size-4 shrink-0 text-primary" />
                {stage.label}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{formatIndianCurrency(stage.value)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {stage.change === null ? "Revenue before any removal" : `${formatIndianCurrency(stage.change)} from the step before`}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Adding the revenue column as it stands, mixing rupees, dollars and dirhams, would give{" "}
        {formatIndianCurrency(revenue.unconverted)}, which understates revenue by{" "}
        {formatIndianCurrency(revenue.allRows - revenue.unconverted)} on the same rows.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label} className="gap-2 py-5">
            <CardHeader className="px-5">
              <CardDescription className="flex items-center gap-2">
                <CheckCircle aria-hidden className="size-4 shrink-0 text-success" />
                {card.label}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{card.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{card.context}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-l-4 border-l-warning py-5">
        <CardHeader className="px-5">
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle aria-hidden className="size-4 text-warning" />
            Key insight
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5">
          <p>
            Without the date fix, monthly revenue trends would show false seasonality: revenue would
            appear spread across months that fall outside the actual business period.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
