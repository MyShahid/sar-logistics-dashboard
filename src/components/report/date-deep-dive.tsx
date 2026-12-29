import { format, parseISO } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/formatters";
import type { DateExample, ReportData } from "@/lib/report-data";
import type { CleaningLogEntry } from "@/lib/types";
import { MonthDistributionChart } from "./month-distribution-chart";

const COLUMN_LABELS = {
  booking_date: "Booking",
  invoice_date: "Invoice",
  payment_date: "Payment",
} as const;

type Counts = { violation_counts?: { rows: number } };

function Examples({ rows, reading }: { rows: DateExample[]; reading: string }) {
  return rows.map((row) => (
    <TableRow key={row.jobNo}>
      <TableCell className="font-mono">{row.jobNo}</TableCell>
      <TableCell>{row.stored}</TableCell>
      <TableCell className="font-medium">{row.corrected}</TableCell>
      <TableCell>{row.invoice ? format(parseISO(row.invoice), "d MMM yyyy") : "—"}</TableCell>
      <TableCell className="min-w-56 whitespace-normal text-muted-foreground">{reading}</TableCell>
    </TableRow>
  ));
}

export function DateDeepDive({ data, dateRows, dateOrder }: {
  data: ReportData;
  /** Rows with at least one corrected date. */
  dateRows: number;
  /** The date-order entry from the cleaning log. */
  dateOrder?: CleaningLogEntry;
}) {
  const swapped = data.columns.reduce((sum, c) => sum + c.swapped, 0);
  const bothPlausible = data.columns.reduce((sum, c) => sum + c.bothPlausible, 0);
  const before = (dateOrder?.before_example as Counts | undefined)?.violation_counts?.rows;
  const after = (dateOrder?.after_example as Counts | undefined)?.violation_counts?.rows;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">
          <h2>Deep dive: the date format ambiguity</h2>
        </CardTitle>
        <CardDescription>How swapped days and months were found and corrected</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 leading-relaxed">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "Rows corrected", value: dateRows, tone: "border-primary/30 bg-primary/5" },
            { label: "Dates fixed", value: swapped, tone: "border-success/30 bg-success/5" },
            { label: "Ambiguous dates", value: bothPlausible, tone: "border-warning/40 bg-warning/10" },
          ].map((stat) => (
            <div key={stat.label} className={`flex flex-col-reverse rounded-lg border p-4 ${stat.tone}`}>
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="text-4xl font-bold tracking-tight tabular-nums">{formatNumber(stat.value)}</dd>
            </div>
          ))}
        </dl>
        <section className="space-y-3">
          <h3 className="font-semibold">The problem</h3>
          <p>
            Excel stores a date as a serial number, not as the characters that were typed. When
            day-first text such as 09/10/2026 (9 October) is read by a month-first system, it is
            silently saved as 10 September. This can only happen when the day is 12 or lower. Higher
            days are not valid months, so those cells stay as text.
          </p>
          <p>
            The file shows exactly that split. Every text date in all three columns has a day of 13
            or higher. The remaining cells are serial numbers, and many of them point to months in
            which the business recorded no unambiguous date at all.
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold">The method</h3>
          <p>
            The text dates cannot have been misread, so they show which months each column really
            covers: September to November for bookings, and September to December for invoices and
            payments. A serial date is swapped back when its <em>stored day</em> is one of those
            months, because only then could it be a day-first date that was flipped. Any other serial
            is left alone as a genuine date. That covers {formatNumber(data.genuineBookingSerials)} booking
            serials, {formatNumber(data.impossibleToSwap)} of which have a day above 12 and could not be
            swapped at all.
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Column</TableHead>
                <TableHead className="text-right">Text cells</TableHead>
                <TableHead className="text-right">Serial cells</TableHead>
                <TableHead className="text-right">Swapped back</TableHead>
                <TableHead className="text-right">Either reading possible</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.columns.map((c) => (
                <TableRow key={c.column}>
                  <TableCell>{COLUMN_LABELS[c.column]}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(c.text)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(c.serial)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(c.swapped)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(c.bothPlausible)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        <MonthDistributionChart data={data.months} />

        <section className="space-y-3">
          <h3 className="font-semibold">Worked examples</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>Stored as</TableHead>
                <TableHead>Corrected to</TableHead>
                <TableHead>Invoiced</TableHead>
                <TableHead>Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <Examples rows={data.clearExamples} reading="Clear: stored month is outside the booking period" />
              <Examples rows={data.ambiguousExamples} reading="Judgment: both readings are in the period" />
            </TableBody>
          </Table>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold">Does the correction hold up?</h3>
          {before !== undefined && after !== undefined && (
            <p>
              An independent test is whether events happen in a sensible order: booking, then
              invoice, then payment. Before the correction, <strong>{formatNumber(before)} rows</strong>{" "}
              broke that order. After it, <strong>{formatNumber(after)}</strong> do. The rule never
              looks at the order of dates, so this is evidence that it recovers the original values.
            </p>
          )}
        </section>

        <section className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
          <h3 className="font-semibold">What remains uncertain</h3>
          <p>
            For {formatNumber(bothPlausible)} of the {formatNumber(swapped)} swapped dates, the stored
            value was also inside the business period. They are swapped because no text date has a day
            of 12 or lower, which suggests every such date was converted. That is an inference, not
            proof: the genuine serials show the file holds some real date values too.
          </p>
          {data.doubtful.length > 0 && (
            <p>
              {data.doubtful.join(", ")} should be checked against source documents. Each is invoiced
              before its corrected booking date, while the stored date would have been in order.
            </p>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
