"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

/** `position` is the row's place in the table, not the pipeline step that found the issue. */
function IssueRow({ entry, position }: { entry: CleaningLogEntry; position: number }) {
  const [open, setOpen] = useState(false);

  const detailsId = `issue-${entry.issue_number}-details`;

  return (
    <TableBody className="border-b">
      <TableRow className="cursor-pointer" onClick={() => setOpen(!open)}>
        <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">{position}</TableCell>
        <TableCell className="whitespace-normal">
          {/* The button makes the row operable from the keyboard. */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            className="flex items-center gap-2 rounded-sm text-left font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(!open);
            }}
          >
            <ChevronRight className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-90")} />
            {entry.issue_title}
          </button>
        </TableCell>
        <TableCell>
          <Badge variant="outline" className={SEVERITY_STYLES[entry.severity]}>
            {entry.severity}
          </Badge>
        </TableCell>
        <TableCell className="text-right tabular-nums">{formatNumber(entry.rows_affected)}</TableCell>
        <TableCell className="hidden sm:table-cell">{ACTION_LABELS[entry.action_taken]}</TableCell>
      </TableRow>
      <TableRow className="border-0 hover:bg-transparent">
        <TableCell colSpan={5} className="max-w-0 p-0 whitespace-normal">
          {/* Animating the grid row from 0fr to 1fr slides the details open. */}
          <div
            id={detailsId}
            inert={!open}
            className={cn("grid transition-all duration-200", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
          >
            <div className="overflow-hidden">
              <div className="space-y-4 bg-muted/60 px-2 py-4 sm:px-4">
                <p className="text-sm font-medium sm:hidden">{ACTION_LABELS[entry.action_taken]}</p>
                <p className="text-sm break-words">{entry.description}</p>
                <ExampleTable title="Before" example={(entry.before_example ?? {}) as Example} />
                <ExampleTable title="After" example={(entry.after_example ?? {}) as Example} />
              </div>
            </div>
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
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
      {sorted.map((entry, index) => (
        <IssueRow key={entry.issue_number} entry={entry} position={index + 1} />
      ))}
    </Table>
  );
}
