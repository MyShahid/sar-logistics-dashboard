import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "AI Log | SAR Logistics Dashboard" };

const PROMPTS = [
  "Analyze the dataset for data quality issues, focusing on date format ambiguities between dd/mm and mm/dd formats in Excel-parsed dates",
  "Build a cleaning pipeline that detects and fixes date swaps by checking if the stored day value could be a valid month for the column's expected date range (booking: Sep-Nov, invoice/payment: Sep-Dec)",
  "Create a Kanban-style pipeline board with drag-and-drop using @hello-pangea/dnd, with optimistic updates that revert on Supabase write failure",
  "Generate the trade lane map showing arcs between origin and destination ports, with thickness proportional to shipment volume and separate curves for each direction",
  "Build the data quality report page with a statistical deep dive on the date ambiguity problem, including before/after distribution charts",
];

const MISTAKES = [
  "Claude initially found 644 serial-number cells in booking_date and treated them all as date swaps, checking only that one column. Verification showed that not all serials needed swapping, and that invoice_date and payment_date had the same problem. The corrected pipeline checks all three date columns and applies the swap only when the stored day is a valid month for that column's range — fixing 967 rows in total.",
  "Claude identified INMUN port code as Mumbai. Research showed INMUN is actually Mundra port in Gujarat — Mumbai's seaport is INNSA (Nhava Sheva). The port coordinates and labels were corrected.",
  "The initial cancelled shipment count was 105. Claude had only counted cancelled jobs with zero revenue. A recount found 115 cancelled shipments — 10 had non-zero revenue/cost amounts that needed to be excluded from KPI calculations.",
];

function NumberedCards({ label, items }: { label: string; items: string[] }) {
  return (
    <ol className="space-y-4">
      {items.map((text, index) => (
        <li key={text}>
          <Card className="gap-2 py-5">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground"
                >
                  {index + 1}
                </span>
                <h3>
                  {label} {index + 1}
                </h3>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 leading-relaxed break-words">{text}</CardContent>
          </Card>
        </li>
      ))}
    </ol>
  );
}

export default function AiLogPage() {
  return (
    <>
      <header className="w-full border-b bg-card">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight">AI Log</h1>
          <p className="text-sm text-muted-foreground">
            Prompts given to the AI while building this project, and mistakes it made that were
            caught and corrected
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-10 px-4 py-6 sm:px-6">
        <section aria-labelledby="prompts" className="space-y-4">
          <h2 id="prompts" className="text-xl font-semibold">Prompts used</h2>
          <NumberedCards label="Prompt" items={PROMPTS} />
        </section>
        <section aria-labelledby="mistakes" className="space-y-4">
          <h2 id="mistakes" className="text-xl font-semibold">AI mistakes caught</h2>
          <NumberedCards label="Mistake" items={MISTAKES} />
        </section>
      </main>
    </>
  );
}
