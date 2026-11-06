import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { prismaErrorCode } from "@/lib/cms";

type RouteContext = { params: Promise<{ id: string }> };

/** DELETE /api/admin/media/:id → { ok: true } */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    await db.mediaAsset.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }
    console.error(`[admin] Failed to delete media "${id}"`, error);
    return NextResponse.json({ error: "Failed to delete media" }, { status: 500 });
  }
}
