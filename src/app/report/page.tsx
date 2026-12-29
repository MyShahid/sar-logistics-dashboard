import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { DateDeepDive } from "@/components/report/date-deep-dive";
import { ImpactSummary } from "@/components/report/impact-summary";
import { IssuesTable } from "@/components/report/issues-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/formatters";
import { getCleaningLog } from "@/lib/queries";
import { getReportData } from "@/lib/report-data";

export const metadata: Metadata = { title: "Data Quality Report | SAR Logistics Dashboard" };

const RECOMMENDATIONS = [
  {
    title: "Standardize dates in source systems",
    text: "Store and export dates as true date values in ISO 8601 (YYYY-MM-DD). This removes the day-month ambiguity at its origin.",
  },
  {
    title: "Validate zone against branch at entry",
    text: "Derive the zone from the branch instead of typing it, and pick salesperson names from a list, so neither can drift.",
  },
  {
    title: "Flag exceptions as they happen",
    text: "Alert on negative-margin jobs, delivered jobs without an invoice and payments on in-transit jobs, while they can still be acted on.",
  },
];

export default async function ReportPage() {
  const [entries, data] = await Promise.all([getCleaningLog(), getReportData()]);
  const affected = Object.fromEntries(entries.map((e) => [e.issue_number, e.rows_affected]));

  const stats = [
    { value: data.rawRows, label: "raw records" },
    { value: data.duplicates, label: "duplicates removed" },
    { value: data.uniqueRows, label: "unique records" },
    { value: data.cancelled, label: "cancelled excluded" },
    { value: data.analysed, label: "analyzed" },
  ];

  return (
    <>
      <header className="w-full border-b bg-card">
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Data Quality Report</h1>
            <p className="text-sm text-muted-foreground">
              Analysis of {formatNumber(data.rawRows)} raw shipment records from the SAR Transport dataset
            </p>
          </div>
          <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {stats.map((stat, index) => (
              <li key={stat.label} className="flex items-center gap-3">
                {index > 0 && <ArrowRight aria-hidden className="size-4 text-muted-foreground" />}
                <span>
                  <strong className="text-xl tabular-nums">{formatNumber(stat.value)}</strong>{" "}
                  <span className="text-sm text-muted-foreground">{stat.label}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      {/* min-w-0 keeps wide tables scrolling inside their cards. */}
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 *:min-w-0 sm:px-6">
        <section aria-labelledby="methodology" className="space-y-3 leading-relaxed">
          <h2 id="methodology" className="text-xl font-semibold">Methodology</h2>
          <p>
            An automated TypeScript pipeline reads the raw Excel file, applies ten fixes and checks in
            a fixed order, and loads the cleaned records into Supabase. Order matters: dates are
            repaired before date logic is tested, and duplicates are removed before anything is
            counted. Problems with one defensible correction are fixed. Anomalies that may be real
            business events are flagged and left unchanged.
          </p>
          <p>
            The cleaning is deterministic and reproducible: running the seed script again on the same
            file produces the same cleaned data. No record was edited by hand.
          </p>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Issues found</h2>
            </CardTitle>
            <CardDescription>Most severe first. Select a row for details and examples.</CardDescription>
          </CardHeader>
          <CardContent>
            <IssuesTable entries={entries} />
          </CardContent>
        </Card>

        <DateDeepDive data={data} dateRows={affected[1] ?? 0} dateOrder={entries.find((e) => e.issue_number === 10)} />

        <ImpactSummary data={data} affected={affected} />

        <section aria-labelledby="recommendations" className="space-y-4">
          <h2 id="recommendations" className="text-xl font-semibold">Recommendations</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {RECOMMENDATIONS.map((item) => (
              <Card key={item.title} className="gap-2 py-5">
                <CardHeader className="px-5">
                  <CardTitle className="leading-snug">
                    <h3>{item.title}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 text-sm text-muted-foreground">{item.text}</CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
