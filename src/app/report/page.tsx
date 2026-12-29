import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { DateDeepDive } from "@/components/report/date-deep-dive";
import { PageHeader, PageMain } from "@/components/layout/page-shell";
import { ImpactSummary } from "@/components/report/impact-summary";
import { IssuesTable } from "@/components/report/issues-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/formatters";
import { getCleaningLog } from "@/lib/queries";
import { getReportData } from "@/lib/report-data";

export const metadata: Metadata = { title: "Data Quality Report | SAR Logistics Dashboard" };

// Pre-rendered, then refreshed in the background at most hourly.
export const revalidate = 3600;

const SECTIONS = [
  { id: "summary", label: "Summary" },
  { id: "issues", label: "Issues" },
  { id: "dates", label: "Date Deep Dive" },
  { id: "recommendations", label: "Recommendations" },
];

// Keeps a jumped-to section clear of the sticky bars.
const ANCHOR = "scroll-mt-32 lg:scroll-mt-16";

// Each recommendation takes the severity of the worst issue it addresses.
const RECOMMENDATIONS = [
  {
    title: "Standardize dates in source systems",
    severity: "Critical",
    border: "border-l-destructive",
    text: "Store and export dates as true date values in ISO 8601 (YYYY-MM-DD). This removes the day-month ambiguity at its origin.",
  },
  {
    title: "Validate zone against branch at entry",
    severity: "High",
    border: "border-l-orange-500",
    text: "Derive the zone from the branch instead of typing it, and pick salesperson names from a list, so neither can drift.",
  },
  {
    title: "Flag exceptions as they happen",
    severity: "Medium",
    border: "border-l-warning",
    text: "Alert on negative-margin jobs, delivered jobs without an invoice and payments on in-transit jobs, while they can still be acted on.",
  },
];

export default async function ReportPage() {
  const [log, data] = await Promise.all([getCleaningLog(), getReportData()]);
  const { rows_affected, description } = data.dateIssue;
  const entries = log.map((e) => (e.issue_number === 1 ? { ...e, rows_affected, description } : e));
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
      <PageHeader
        title="Data Quality Report"
        description={`Analysis of ${formatNumber(data.rawRows)} raw shipment records from the SAR Transport dataset`}
      />

      <nav aria-label="Report sections" className="sticky top-14 z-30 border-b bg-card/95 backdrop-blur lg:top-0">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2">
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="block rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <PageMain className="space-y-8">
        <section id="summary" aria-labelledby="methodology" className={`space-y-4 ${ANCHOR}`}>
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
          <Card>
            <CardContent className="space-y-3 leading-relaxed">
              <h2 id="methodology" className="text-xl font-semibold">Methodology</h2>
              <p>
                An automated TypeScript pipeline reads the raw Excel file, applies ten fixes and checks
                in a fixed order, and loads the cleaned records into Supabase. Order matters: dates are
                repaired before date logic is tested, and duplicates are removed before anything is
                counted. Problems with one defensible correction are fixed. Anomalies that may be real
                business events are flagged and left unchanged.
              </p>
              <p>
                The cleaning is deterministic and reproducible: running the seed script again on the
                same file produces the same cleaned data. No record was edited by hand.
              </p>
            </CardContent>
          </Card>
        </section>

        <Card id="issues" className={ANCHOR}>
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

        <div id="dates" className={ANCHOR}>
          <DateDeepDive data={data} dateRows={affected[1] ?? 0} dateOrder={entries.find((e) => e.issue_number === 10)} />
        </div>

        <ImpactSummary data={data} affected={affected} />

        <section id="recommendations" aria-labelledby="recommendations-title" className={`space-y-4 ${ANCHOR}`}>
          <h2 id="recommendations-title" className="text-xl font-semibold">Recommendations</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {RECOMMENDATIONS.map((item) => (
              <Card key={item.title} className={`gap-2 border-l-4 py-5 ${item.border}`}>
                <CardHeader className="px-5">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {item.severity}
                  </p>
                  <CardTitle className="leading-snug">
                    <h3>{item.title}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 text-sm text-muted-foreground">{item.text}</CardContent>
              </Card>
            ))}
          </div>
        </section>
      </PageMain>
    </>
  );
}
