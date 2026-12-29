import type { ShipmentRecord, Zone } from "./aggregations";
import type { ShipmentDirection, TransportMode } from "./types";

export interface ShipmentFilters {
  /** Empty means all zones. */
  zones: Zone[];
  /** Empty means all branches. */
  branches: string[];
  mode: TransportMode | "All";
  direction: ShipmentDirection | "All";
  /** Inclusive booking dates, "YYYY-MM-DD"; empty means unbounded. */
  from: string;
  to: string;
}

export const EMPTY_FILTERS: ShipmentFilters = {
  zones: [],
  branches: [],
  mode: "All",
  direction: "All",
  from: "",
  to: "",
};

export function applyFilters<T extends ShipmentRecord>(
  shipments: T[],
  { zones, branches, mode, direction, from, to }: ShipmentFilters,
): T[] {
  return shipments.filter(
    (s) =>
      (zones.length === 0 || zones.includes(s.zone as Zone)) &&
      (branches.length === 0 || branches.includes(s.branch)) &&
      (mode === "All" || s.mode === mode) &&
      (direction === "All" || s.direction === direction) &&
      (from === "" || s.booking_date >= from) &&
      (to === "" || s.booking_date <= to),
  );
}
