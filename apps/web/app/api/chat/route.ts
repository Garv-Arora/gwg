import { NextResponse } from "next/server";
import { prisma } from "@adaapt/db";
import { ChatRequest } from "@adaapt/shared";
import { groundedAnswer, makeChatDeps } from "@adaapt/brain";
import { tenantFromRequest } from "../../../lib/tenant";

export const runtime = "nodejs";

/** Grounded chat endpoint (PRD §10 M5): retrieve → synthesize → cite. */
export async function POST(req: Request) {
  const ctx = tenantFromRequest(req);
  if (!ctx)
    return NextResponse.json({ error: "missing x-tenant-id" }, { status: 401 });

  const parsed = ChatRequest.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await groundedAnswer(makeChatDeps(prisma), ctx, {
    message: parsed.data.message,
    conversationId: parsed.data.conversationId,
  });
  return NextResponse.json(result);
}
