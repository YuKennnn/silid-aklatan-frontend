/**
 * Public browser environment configuration.
 * Never store Supabase secret keys, Google client secrets, or database URLs here.
 */

export interface PublicEnv {
  supabaseUrl: string;
  supabasePublishableKey: string;
  apiUrl: string;
  enableDemoLogin: boolean;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function getPublicEnv(): PublicEnv {
  const supabaseUrl = stripTrailingSlash(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "https://lmexltbreykhdjcikdpo.supabase.co",
  );
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || "";
  const apiUrl = stripTrailingSlash(
    process.env.NEXT_PUBLIC_API_URL?.trim() || "https://silid-aklatan-backend.onrender.com",
  );
  const enableDemoLogin = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

  return {
    supabaseUrl,
    supabasePublishableKey,
    apiUrl,
    enableDemoLogin,
  };
}

export function isSupabaseConfigured(): boolean {
  const { supabaseUrl, supabasePublishableKey } = getPublicEnv();
  return (
    supabaseUrl.startsWith("https://") &&
    supabasePublishableKey.length > 0 &&
    supabasePublishableKey !== "sb_publishable_replace_me"
  );
}
