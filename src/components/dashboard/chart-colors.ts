import type { Zone } from "@/lib/aggregations";

// The palette lives in globals.css. Zone charts also name the zone in text, so
// color is never the only cue.
export const ZONE_COLORS: Record<Zone, string> = {
  West: "var(--chart-1)",
  North: "var(--chart-2)",
  South: "var(--chart-3)",
  East: "var(--chart-4)",
};

export const MODE_COLORS = { Sea: "var(--chart-1)", Air: "var(--chart-2)" } as const;
export const DIRECTION_COLORS = { Import: "var(--chart-3)", Export: "var(--chart-4)" } as const;
