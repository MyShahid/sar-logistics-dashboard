import type { EnquiryStage } from "@/lib/types";

export const STAGE_BADGE_CLASSES: Record<EnquiryStage, string> = {
  New: "bg-slate-100 text-slate-700",
  Contacted: "bg-blue-100 text-blue-800",
  Quoted: "bg-amber-100 text-amber-800",
  Won: "bg-green-100 text-green-800",
  Lost: "bg-red-100 text-red-800",
};

export const STAGE_COLUMN_CLASSES: Record<EnquiryStage, string> = {
  New: "bg-muted",
  Contacted: "bg-muted",
  Quoted: "bg-muted",
  Won: "bg-green-50 border-green-200",
  Lost: "bg-red-50 border-red-200",
};
