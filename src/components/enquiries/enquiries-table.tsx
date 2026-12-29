"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatIndianCurrency } from "@/lib/formatters";
import { ENQUIRY_STAGES, type Enquiry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { STAGE_BADGE_CLASSES } from "./stage-styles";

// The first `KEY_COLUMNS` show by default; the rest sit behind a toggle.
const COLUMNS = [
  { key: "customer_name", label: "Customer" },
  { key: "contact_email", label: "Contact" },
  { key: "stage", label: "Stage" },
  { key: "source", label: "Source" },
  { key: "estimated_value", label: "Est. value" },
  { key: "salesperson", label: "Salesperson" },
  { key: "date", label: "Date" },
  { key: "mode", label: "Mode" },
  { key: "origin", label: "Origin" },
  { key: "destination", label: "Destination" },
  { key: "cargo_type", label: "Cargo" },
  { key: "notes", label: "Notes" },
  { key: "created_at", label: "Created" },
  { key: "updated_at", label: "Updated" },
] as const;

const KEY_COLUMNS = 6;

type SortKey = (typeof COLUMNS)[number]["key"];
type Sort = { key: SortKey; ascending: boolean };

function sortValue(enquiry: Enquiry, key: SortKey): string | number | null {
  // Stages sort by pipeline position, not alphabetically.
  if (key === "stage") return ENQUIRY_STAGES.indexOf(enquiry.stage);
  return enquiry[key] === "" ? null : enquiry[key];
}

function compare(a: Enquiry, b: Enquiry, { key, ascending }: Sort): number {
  const x = sortValue(a, key);
  const y = sortValue(b, key);
  // Blank values stay at the bottom in both directions.
  if (x === null || y === null) return Number(x === null) - Number(y === null);
  const order =
    typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
  return ascending ? order : -order;
}

function cell(enquiry: Enquiry, key: SortKey) {
  switch (key) {
    case "date":
      return format(parseISO(enquiry.date), "d MMM yyyy");
    case "created_at":
    case "updated_at": {
      const value = enquiry[key];
      return value ? format(parseISO(value), "d MMM yyyy, HH:mm") : "—";
    }
    case "estimated_value":
      return formatIndianCurrency(enquiry.estimated_value ?? 0);
    case "stage":
      return <Badge className={STAGE_BADGE_CLASSES[enquiry.stage]}>{enquiry.stage}</Badge>;
    case "notes":
      return (
        <span className="block max-w-64 truncate" title={enquiry.notes ?? undefined}>
          {enquiry.notes || "—"}
        </span>
      );
    default:
      return enquiry[key] || "—";
  }
}

export function EnquiriesTable({
  enquiries,
  onOpen,
}: {
  enquiries: Enquiry[];
  onOpen: (enquiry: Enquiry) => void;
}) {
  // null keeps the fetched order: newest first.
  const [sort, setSort] = useState<Sort | null>(null);
  const [showAll, setShowAll] = useState(false);
  const rows = sort ? [...enquiries].sort((a, b) => compare(a, b, sort)) : enquiries;
  const columns = showAll ? COLUMNS : COLUMNS.slice(0, KEY_COLUMNS);

  function toggleColumns() {
    // Don't leave the table ordered by a column that is no longer visible.
    if (showAll && sort && !COLUMNS.slice(0, KEY_COLUMNS).some(({ key }) => key === sort.key)) setSort(null);
    setShowAll(!showAll);
  }

  return (
    <Card className="min-w-0 gap-1 p-2">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" aria-pressed={showAll} onClick={toggleColumns}>
          <Columns3 aria-hidden />
          {showAll ? "Show key columns" : "Show all columns"}
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map(({ key, label }) => {
              const active = sort?.key === key;
              const Icon = !active ? ArrowUpDown : sort.ascending ? ArrowUp : ArrowDown;
              return (
                <TableHead
                  key={key}
                  aria-sort={active ? (sort.ascending ? "ascending" : "descending") : undefined}
                >
                  <button
                    type="button"
                    className="flex items-center gap-1 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    onClick={() => setSort({ key, ascending: active ? !sort.ascending : true })}
                  >
                    {label}
                    <Icon aria-hidden className={cn("size-3.5", !active && "opacity-30")} />
                  </button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((enquiry) => (
            <TableRow
              key={enquiry.id}
              tabIndex={0}
              data-enquiry-id={enquiry.id}
              className="cursor-pointer outline-none focus-visible:bg-muted"
              onClick={() => onOpen(enquiry)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onOpen(enquiry);
                }
              }}
            >
              {columns.map(({ key }) => (
                <TableCell key={key}>{cell(enquiry, key)}</TableCell>
              ))}
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-8 text-muted-foreground">
                No enquiries yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
