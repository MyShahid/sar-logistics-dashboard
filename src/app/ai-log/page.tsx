import type { Metadata } from "next";
import { AlertTriangle, MessageSquare } from "lucide-react";
import { PageHeader, PageMain } from "@/components/layout/page-shell";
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
  "Claude initially found 644 serial-number cells in booking_date and treated them all as date swaps, checking only that one column. Verification showed that not all serials needed swapping, and that invoice_date and payment_date had the same problem. The corrected pipeline checks all three date columns and applies the swap only when the stored day is a valid month for that column's range — fixing 953 rows after duplicates are removed.",
  "Claude identified INMUN port code as Mumbai. Research showed INMUN is actually Mundra port in Gujarat — Mumbai's seaport is INNSA (Nhava Sheva). The port coordinates and labels were corrected.",
  "The initial cancelled shipment count was 105. Claude had only counted cancelled jobs with zero revenue. A recount found 115 cancelled shipments — 10 had non-zero revenue/cost amounts that needed to be excluded from KPI calculations.",
];

const TONES = {
  prompt: { icon: MessageSquare, border: "border-l-primary", circle: "bg-primary text-white", text: "text-primary" },
  mistake: { icon: AlertTriangle, border: "border-l-warning", circle: "bg-warning text-foreground", text: "text-amber-700" },
};

function LogSection({
  id,
  eyebrow,
  title,
  label,
  tone,
  items,
}: {
  id: string;
  eyebrow: string;
  title: string;
  label: string;
  tone: keyof typeof TONES;
  items: string[];
}) {
  const { icon: Icon, border, circle, text: color } = TONES[tone];

  return (
    <section aria-labelledby={id} className="space-y-4">
      <div>
        <p className={`text-xs font-semibold tracking-wide uppercase ${color}`}>{eyebrow}</p>
        <h2 id={id} className="flex items-center gap-2 text-xl font-semibold">
          <Icon aria-hidden className={`size-5 ${color}`} />
          {title}
        </h2>
      </div>
      <ol className="space-y-4">
        {items.map((text, index) => (
          <li key={text}>
            <Card className={`gap-2 border-l-4 py-5 ${border}`}>
              <CardHeader className="px-5">
                <CardTitle className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm ${circle}`}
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
    </section>
  );
}

export default function AiLogPage() {
  return (
    <>
      <PageHeader
        title="AI Log"
        description="Prompts given to the AI while building this project, and mistakes it made that were caught and corrected"
      />
      <PageMain className="space-y-10">
        <LogSection id="prompts" eyebrow="What I asked" title="Prompts used" label="Prompt" tone="prompt" items={PROMPTS} />
        <LogSection id="mistakes" eyebrow="What went wrong" title="AI mistakes caught" label="Mistake" tone="mistake" items={MISTAKES} />
      </PageMain>
    </>
  );
}
