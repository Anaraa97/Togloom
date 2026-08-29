// _shared/supabaseAdmin.ts
//
// Service-role client, used ONLY inside Edge Functions (never shipped to
// the client). Bypasses RLS — this is what makes it the sole writer for
// game_roles / game_sessions / game_events / scores / phases.
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set as Edge Function
// environment variables in the Supabase dashboard — never hardcoded here.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables"
  );
}

export const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
