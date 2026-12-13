import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Health check endpoint for monitoring and Postman API verification.
 * Also reports whether Supabase database connection is configured and reachable.
 */
export async function GET() {
  const hasEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let databaseStatus: "connected" | "not_configured" | "error" = "not_configured";
  let storeName = "Ghani Store";

  if (hasEnv) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("business_settings")
        .select("business_name")
        .limit(1)
        .maybeSingle();

      if (error) {
        databaseStatus = "error";
      } else {
        databaseStatus = "connected";
        if (data?.business_name) {
          storeName = data.business_name;
        }
      }
    } catch {
      databaseStatus = "error";
    }
  }

  const isHealthy = databaseStatus === "connected";

  return NextResponse.json(
    {
      status: isHealthy ? "ok" : "degraded",
      store: storeName,
      database: databaseStatus,
      environment: process.env.NODE_ENV ?? "development",
      timestamp: new Date().toISOString(),
    },
    { status: isHealthy ? 200 : 503 }
  );
}
