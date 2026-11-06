import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { prismaErrorCode } from "@/lib/cms";
import { firstZodIssue, messagePatchSchema } from "@/lib/cms-validation";

type RouteContext = { params: Promise<{ id: string }> };

/** PATCH /api/admin/messages/:id → { item: {...} } (mark read/unread) */
export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = messagePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodIssue(parsed.error) }, { status: 400 });
  }

  try {
    const item = await db.contactMessage.update({
      where: { id },
      data: { read: parsed.data.read },
    });
    return NextResponse.json({ item });
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    console.error(`[admin] Failed to update message "${id}"`, error);
    return NextResponse.json({ error: "Failed to update message" }, { status: 500 });
  }
}

/** DELETE /api/admin/messages/:id → { ok: true } */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    await db.contactMessage.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    console.error(`[admin] Failed to delete message "${id}"`, error);
    return NextResponse.json({ error: "Failed to delete message" }, { status: 500 });
  }
}
