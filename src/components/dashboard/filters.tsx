"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
        <SelectTrigger id={id} className="w-full">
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
  const update = (changes: Partial<ShipmentFilters>) => onChange({ ...filters, ...changes });
  const reversed = filters.from !== "" && filters.to !== "" && filters.from > filters.to;

  return (
    <Card className="gap-2 p-4">
      <div role="group" aria-label="Filters" className="grid grid-cols-2 items-end gap-3 md:grid-cols-4 xl:grid-cols-7">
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
          <div key={key} className="grid gap-1.5">
            <Label htmlFor={`filter-${key}`}>{key === "from" ? "Booked from" : "Booked to"}</Label>
            <Input
              id={`filter-${key}`}
              type="date"
              min={dateRange.min}
              max={dateRange.max}
              value={filters[key]}
              aria-invalid={reversed}
              onChange={(event) => update({ [key]: event.target.value })}
            />
          </div>
        ))}
        <Button variant="secondary" onClick={() => onChange(EMPTY_FILTERS)}>
          Reset
        </Button>
      </div>
      {reversed && (
        <p role="alert" className="text-sm text-destructive">
          The start date is after the end date.
        </p>
      )}
    </Card>
  );
}
