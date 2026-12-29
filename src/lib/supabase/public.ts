import { createClient } from "@supabase/supabase-js";

/**
 * Anonymous, cookie-free client for public read-only data. Reading cookies
 * would force a page to render on every request.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
