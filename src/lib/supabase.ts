import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "./env";

let cachedClient: SupabaseClient | null = null;

/**
 * Browser-only Supabase Auth client configured with PKCE.
 * Used strictly for Google OAuth (@dnsc.edu.ph) and dev demo sign-in.
 * All application data flows through the FastAPI backend API, never Supabase PostgREST.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const { supabaseUrl, supabasePublishableKey } = getPublicEnv();
  // Placeholder key allows SSR/static build evaluation without crashing when env is unset;
  // interactive auth checks isSupabaseConfigured() before triggering OAuth.
  const key = supabasePublishableKey || "sb_publishable_unconfigured";

  cachedClient = createClient(supabaseUrl, key, {
    auth: {
      flowType: "pkce",
      // /auth/callback performs the single explicit PKCE exchange so codes never double-exchange.
      detectSessionInUrl: false,
      persistSession: true,
      autoRefreshToken: true,
    },
  });

  return cachedClient;
}
