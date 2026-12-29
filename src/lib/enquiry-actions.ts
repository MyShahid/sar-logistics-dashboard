/** Browser-side reads and writes for the enquiries table (RLS allows the anon key). */
import { createClient } from "@/lib/supabase/client";
import type { Enquiry, EnquiryStage } from "@/lib/types";

export type EnquiryInput = Omit<Enquiry, "id" | "created_at" | "updated_at">;

// PostgREST returns at most 1,000 rows per request.
const PAGE_SIZE = 1000;

export async function fetchEnquiries(): Promise<Enquiry[]> {
  const supabase = createClient();
  const rows: Enquiry[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data as Enquiry[]));
    if (data.length < PAGE_SIZE) return rows;
  }
}

export async function createEnquiry(data: EnquiryInput): Promise<void> {
  const { error } = await createClient().from("enquiries").insert(data);
  if (error) throw new Error(error.message);
}

// `.single()` turns "no row matched" (deleted elsewhere) into an error.
export async function updateEnquiry(id: string, data: Partial<EnquiryInput>): Promise<void> {
  const { error } = await createClient()
    .from("enquiries")
    .update(data)
    .eq("id", id)
    .select("id")
    .single();
  if (error) throw new Error(error.message);
}

export function updateEnquiryStage(id: string, stage: EnquiryStage): Promise<void> {
  return updateEnquiry(id, { stage });
}

/** The caller is responsible for confirming with the user first. */
export async function deleteEnquiry(id: string): Promise<void> {
  const { error } = await createClient().from("enquiries").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
