import type { EnquiryStage } from "@/lib/types";

export const STAGE_BADGE_CLASSES: Record<EnquiryStage, string> = {
  New: "bg-sky-100 text-sky-800",
  Contacted: "bg-yellow-100 text-yellow-800",
  Quoted: "bg-violet-100 text-violet-800",
  Won: "bg-green-100 text-green-800",
  Lost: "bg-red-100 text-red-800",
};

export const STAGE_COLUMN_CLASSES: Record<EnquiryStage, string> = {
  New: "border-t-primary bg-slate-200/60",
  Contacted: "border-t-yellow-400 bg-slate-200/60",
  Quoted: "border-t-chart-3 bg-slate-200/60",
  Won: "border-t-success bg-green-50",
  Lost: "border-t-destructive bg-red-50",
};
