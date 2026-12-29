"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/formatters";
import type { CleaningAction, CleaningLogEntry, Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

const SEVERITY_ORDER: Severity[] = ["Critical", "High", "Medium", "Low"];

const SEVERITY_STYLES: Record<Severity, string> = {
  Critical: "border-red-200 bg-red-100 text-red-800",
  High: "border-orange-200 bg-orange-100 text-orange-800",
  Medium: "border-amber-200 bg-amber-50 text-amber-800",
  Low: "border-slate-200 bg-slate-100 text-slate-700",
};

const ACTION_LABELS: Record<CleaningAction, string> = {
  auto_fixed: "Fixed automatically",
  flagged: "Flagged, kept",
  excluded: "Removed",
};

// Postgres JSONB does not keep key order, so columns are ordered here.
const COLUMN_ORDER = [
  "job_no", "branch", "zone", "salesperson", "customer", "status", "currency",
  "booking_date", "invoice_date", "payment_date",
  "revenue", "cost", "revenue_inr", "cost_inr", "flag",
];

interface Example {
  rows?: Record<string, unknown>[];
  violation_counts?: Record<string, number>;
}

const rank = (column: string) => {
  const index = COLUMN_ORDER.indexOf(column);
  return index === -1 ? COLUMN_ORDER.length : index;
};

const label = (key: string) => key.replaceAll("_", " ");

function ExampleTable({ title, example }: { title: string; example: Example }) {
  const rows = example.rows ?? [];
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))].sort((a, b) => rank(a) - rank(b));

  return (
    <div className="min-w-0">
      <h4 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h4>
      {example.violation_counts && (
        <p className="mb-2 text-sm">
          {Object.entries(example.violation_counts)
            .map(([key, count]) => `${label(key)}: ${formatNumber(count)}`)
            .join(" · ")}
        </p>
      )}
      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col" className="px-2 py-1.5 font-medium whitespace-nowrap">
                  {label(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono">
            {rows.map((row, index) => (
              <tr key={index} className="border-t">
                {columns.map((column) => (
                  <td key={column} className="px-2 py-1.5 whitespace-pre">
                    {row[column] === null || row[column] === undefined ? "—" : String(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function IssueRow({ entry }: { entry: CleaningLogEntry }) {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible asChild open={open} onOpenChange={setOpen}>
      <TableBody className="border-b">
        <TableRow className="cursor-pointer" onClick={() => setOpen(!open)}>
          <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">{entry.issue_number}</TableCell>
          <TableCell className="whitespace-normal">
            {/* The button makes the row operable from the keyboard. */}
            <CollapsibleTrigger asChild>
              <button type="button" className="flex items-center gap-2 text-left font-medium" onClick={(e) => e.stopPropagation()}>
                <ChevronRight className={cn("size-4 shrink-0 transition-transform", open && "rotate-90")} />
                {entry.issue_title}
              </button>
            </CollapsibleTrigger>
          </TableCell>
          <TableCell>
            <Badge variant="outline" className={SEVERITY_STYLES[entry.severity]}>
              {entry.severity}
            </Badge>
          </TableCell>
          <TableCell className="text-right tabular-nums">{formatNumber(entry.rows_affected)}</TableCell>
          <TableCell className="hidden sm:table-cell">{ACTION_LABELS[entry.action_taken]}</TableCell>
        </TableRow>
        <CollapsibleContent asChild>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableCell colSpan={5} className="max-w-0 whitespace-normal">
              <div className="space-y-4 py-2 sm:px-2">
                <p className="text-sm font-medium sm:hidden">{ACTION_LABELS[entry.action_taken]}</p>
                <p className="text-sm break-words">{entry.description}</p>
                <ExampleTable title="Before" example={(entry.before_example ?? {}) as Example} />
                <ExampleTable title="After" example={(entry.after_example ?? {}) as Example} />
              </div>
            </TableCell>
          </TableRow>
        </CollapsibleContent>
      </TableBody>
    </Collapsible>
  );
}

export function IssuesTable({ entries }: { entries: CleaningLogEntry[] }) {
  const sorted = [...entries].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
      a.issue_number - b.issue_number,
  );

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="hidden sm:table-cell">#</TableHead>
          <TableHead>Issue</TableHead>
          <TableHead>Severity</TableHead>
          <TableHead className="text-right">Rows</TableHead>
          <TableHead className="hidden sm:table-cell">Action taken</TableHead>
        </TableRow>
      </TableHeader>
      {sorted.map((entry) => (
        <IssueRow key={entry.issue_number} entry={entry} />
      ))}
    </Table>
  );
}
