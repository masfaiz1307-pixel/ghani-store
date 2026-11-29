import { NextResponse } from "next/server";

/**
 * Health check endpoint for monitoring and Postman API verification.
 * Returns application status, store name, and current server timestamp.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      store: "Ghani Store",
      environment: process.env.NODE_ENV ?? "development",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
