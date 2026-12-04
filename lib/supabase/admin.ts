import { createClient } from "@supabase/supabase-js";

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server configuration is missing");

  if (process.env.SCRAPERITE_LOCAL_SMTP === "true") {
    const loopback = ["localhost", "127.0.0.1", "[::1]"];
    if (process.env.NODE_ENV !== "development" || !loopback.includes(new URL(url).hostname)) {
      throw new Error("Local inbox testing requires a local Supabase project in development");
    }
  }

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}
