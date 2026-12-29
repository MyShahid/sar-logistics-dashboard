"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarIcon, ChevronDown, Filter, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Zone } from "@/lib/aggregations";
import { ZONE_BRANCH_MAP } from "@/lib/constants";
import { EMPTY_FILTERS, type ShipmentFilters } from "@/lib/filters";

const ZONES = Object.keys(ZONE_BRANCH_MAP) as Zone[];

function branchesIn(zones: Zone[]): string[] {
  return (zones.length ? zones : ZONES).flatMap((zone) => [...ZONE_BRANCH_MAP[zone]]).sort();
}

function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent">
      <input type="checkbox" className="accent-primary" checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}

function MultiSelect<T extends string>({
  id,
  label,
  options,
  selected,
  onChange,
}: {
  id: string;
  label: string;
  options: T[];
  selected: T[];
  onChange: (selected: T[]) => void;
}) {
  const summary =
    selected.length === 0 ? "All" : selected.length === 1 ? selected[0] : `${selected.length} selected`;

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button id={id} variant="outline" className="w-full justify-between font-normal">
            <span className="truncate">{summary}</span>
            <ChevronDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-h-72 w-52 overflow-y-auto p-1">
          <CheckRow label="All" checked={selected.length === 0} onChange={() => onChange([])} />
          {options.map((option) => (
            <CheckRow
              key={option}
              label={option}
              checked={selected.includes(option)}
              onChange={() =>
                onChange(
                  selected.includes(option)
                    ? selected.filter((value) => value !== option)
                    : [...selected, option],
                )
              }
            />
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

function SingleSelect<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(next) => onChange(next as T)}>
        <SelectTrigger id={id} className="w-full bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** A popover calendar. `value`, `min` and `max` are "YYYY-MM-DD" or empty. */
function DatePicker({
  id,
  label,
  value,
  min,
  max,
  invalid,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min: string;
  max: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;
  const first = min ? parseISO(min) : undefined;
  const last = max ? parseISO(max) : undefined;
  const text = selected ? format(selected, "d MMM yyyy") : "Any date";

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            aria-label={`${label}: ${text}`}
            aria-invalid={invalid}
            className="w-full justify-between font-normal"
          >
            <span className="truncate">{text}</span>
            <CalendarIcon className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            autoFocus
            selected={selected}
            defaultMonth={selected ?? first}
            startMonth={first}
            endMonth={last}
            disabled={[...(first ? [{ before: first }] : []), ...(last ? [{ after: last }] : [])]}
            onSelect={(date) => {
              onChange(date ? format(date, "yyyy-MM-dd") : "");
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function Filters({
  filters,
  onChange,
  dateRange,
}: {
  filters: ShipmentFilters;
  onChange: (filters: ShipmentFilters) => void;
  /** Earliest and latest booking dates in the data. */
  dateRange: { min: string; max: string };
}) {
  // The pickers disable out-of-order days; this covers a reversed range arriving any other way.
  const [endCleared, setEndCleared] = useState(false);
  const update = (changes: Partial<ShipmentFilters>) => {
    const next = { ...filters, ...changes };
    const reversed = next.from !== "" && next.to !== "" && next.from > next.to;
    setEndCleared(reversed);
    onChange(reversed ? { ...next, to: "" } : next);
  };
  const active = [
    filters.zones.length > 0,
    filters.branches.length > 0,
    filters.mode !== "All",
    filters.direction !== "All",
    filters.from !== "",
    filters.to !== "",
  ].filter(Boolean).length;

  return (
    <Card className="gap-3 p-4">
      <div className="flex min-h-8 items-center gap-2">
        <Filter aria-hidden className="size-4 text-primary" />
        <h2 className="text-sm font-semibold">Filters</h2>
        {active > 0 && (
          <>
            <Badge>{active} active</Badge>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => update(EMPTY_FILTERS)}>
              <X aria-hidden />
              Clear all
            </Button>
          </>
        )}
      </div>
      <div role="group" aria-label="Filters" className="grid grid-cols-2 items-end gap-3 md:grid-cols-3 xl:grid-cols-6">
        <MultiSelect
          id="filter-zone"
          label="Zone"
          options={ZONES}
          selected={filters.zones}
          onChange={(zones) => {
            // Drop branches that fall outside the newly selected zones.
            const allowed = branchesIn(zones);
            update({ zones, branches: filters.branches.filter((b) => allowed.includes(b)) });
          }}
        />
        <MultiSelect
          id="filter-branch"
          label="Branch"
          options={branchesIn(filters.zones)}
          selected={filters.branches}
          onChange={(branches) => update({ branches })}
        />
        <SingleSelect
          id="filter-mode"
          label="Mode"
          options={["All", "Sea", "Air"]}
          value={filters.mode}
          onChange={(mode) => update({ mode })}
        />
        <SingleSelect
          id="filter-direction"
          label="Direction"
          options={["All", "Import", "Export"]}
          value={filters.direction}
          onChange={(direction) => update({ direction })}
        />
        {(["from", "to"] as const).map((key) => (
          <DatePicker
            key={key}
            id={`filter-${key}`}
            label={key === "from" ? "Booked from" : "Booked to"}
            value={filters[key]}
            // Each picker is bounded by the other, so the range cannot be reversed.
            min={key === "to" && filters.from ? filters.from : dateRange.min}
            max={key === "from" && filters.to ? filters.to : dateRange.max}
            invalid={key === "to" && endCleared}
            onChange={(value) => update({ [key]: value })}
          />
        ))}
      </div>
      {endCleared && (
        <p role="alert" className="text-sm text-destructive">
          The start date is after the end date, so the end date was cleared.
        </p>
      )}
    </Card>
  );
}
