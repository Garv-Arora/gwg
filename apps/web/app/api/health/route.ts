import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness probe. DB connectivity checks land with the data layer in Phase 1. */
export function GET() {
  return NextResponse.json({ status: "ok", service: "adaapt-brain-web" });
}
