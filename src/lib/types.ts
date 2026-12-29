export type TransportMode = "Sea" | "Air";
export type ShipmentDirection = "Import" | "Export";
export type ShipmentStatus = "Delivered" | "In transit" | "Booked" | "Cancelled";
export type EnquirySource = "Website" | "Referral" | "Cold Call" | "LinkedIn" | "Other";
export type EnquiryStage = "New" | "Quoted" | "Follow-up" | "Won" | "Lost";
export type Severity = "Critical" | "High" | "Medium" | "Low";
export type CleaningAction = "auto_fixed" | "flagged" | "excluded";

/** One entry in `shipments.cleaning_flags`. */
export interface CleaningFlag {
  /** The issue's number, matching `cleaning_log.issue_number`. */
  issue: number;
  /** Short snake_case code, e.g. "cancelled" or "negative_margin". */
  flag: string;
}

/** DATE columns are "YYYY-MM-DD" strings; TIMESTAMPTZ columns are ISO 8601 strings. */
export interface Shipment {
  id: number;
  job_no: string;
  booking_date: string;
  branch: string;
  zone: string;
  salesperson: string;
  customer: string;
  mode: TransportMode;
  direction: ShipmentDirection;
  origin: string;
  destination: string;
  revenue: number;
  cost: number;
  currency: string;
  revenue_inr: number;
  cost_inr: number;
  invoice_date: string | null;
  payment_date: string | null;
  status: ShipmentStatus;
  is_duplicate: boolean | null;
  cleaning_flags: CleaningFlag[] | null;
}

export interface Enquiry {
  id: string;
  date: string;
  customer_name: string;
  contact_email: string | null;
  source: EnquirySource;
  mode: TransportMode;
  origin: string;
  destination: string;
  cargo_type: string | null;
  estimated_value: number | null;
  stage: EnquiryStage;
  notes: string | null;
  salesperson: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface CleaningLogEntry {
  id: number;
  issue_number: number;
  issue_title: string;
  severity: Severity;
  description: string;
  rows_affected: number;
  action_taken: CleaningAction;
  before_example: unknown;
  after_example: unknown;
  created_at: string | null;
}
