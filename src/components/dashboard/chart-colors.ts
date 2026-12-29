import type { Zone } from "@/lib/queries";

// Checked for color-blind separation and contrast on a white card. Zone charts
// also name the zone in text, so color is never the only cue.
export const ZONE_COLORS: Record<Zone, string> = {
  West: "#2a78d6",
  North: "#007a5a",
  South: "#eb6834",
  East: "#4a3aa7",
};

export const MODE_COLORS = { Sea: "#2a78d6", Air: "#1baf7a" } as const;
export const DIRECTION_COLORS = { Import: "#4a3aa7", Export: "#eda100" } as const;
