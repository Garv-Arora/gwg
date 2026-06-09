import { NextResponse } from "next/server";
import { prisma, withTenant } from "@adaapt/db";
import { IngestRequest, type TenantContext } from "@adaapt/shared";
import { ingestDocument, makeIngestDeps } from "@adaapt/ingestion";
import { tenantFromRequest } from "../../../lib/tenant";

export const runtime = "nodejs";

/** Ensure the tenant has an UPLOAD source to attach uploaded docs to (PRD §10 M2). */
async function ensureUploadSource(ctx: TenantContext): Promise<string> {
  return withTenant(ctx.tenantId, async (tx) => {
    const existing = await tx.source.findFirst({
      where: { tenantId: ctx.tenantId, type: "UPLOAD" },
    });
    if (existing) return existing.id;
    const created = await tx.source.create({
      data: { tenantId: ctx.tenantId, type: "UPLOAD", status: "CONNECTED" },
    });
    return created.id;
  });
}

export async function POST(req: Request) {
  const ctx = tenantFromRequest(req);
  if (!ctx)
    return NextResponse.json({ error: "missing x-tenant-id" }, { status: 401 });

  const parsed = IngestRequest.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const sourceId = await ensureUploadSource(ctx);
  const result = await ingestDocument(makeIngestDeps(prisma), ctx, {
    sourceId,
    title: parsed.data.title,
    uri: parsed.data.uri,
    mimeType: parsed.data.mimeType ?? "text/plain",
    content: parsed.data.text,
  });
  return NextResponse.json(result);
}
