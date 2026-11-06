import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getCollectionConfig, prismaErrorCode, toDbData } from "@/lib/cms";
import { firstZodIssue } from "@/lib/cms-validation";

type RouteContext = { params: Promise<{ collection: string; id: string }> };

function isNotFound(error: unknown): boolean {
  return prismaErrorCode(error) === "P2025";
}

/** GET /api/admin/:collection/:id → { item: {...} } */
export async function GET(_request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collection, id } = await context.params;
  const config = getCollectionConfig(collection);
  if (!config) {
    return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 404 });
  }

  try {
    const row = await config.delegate.findUnique({ where: { id } });
    if (!row) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    return NextResponse.json({ item: config.serialize(row) });
  } catch (error) {
    console.error(`[admin] Failed to fetch "${collection}/${id}"`, error);
    return NextResponse.json({ error: "Failed to load item" }, { status: 500 });
  }
}

/** PUT /api/admin/:collection/:id → { item: {...} } (partial update) */
export async function PUT(request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collection, id } = await context.params;
  const config = getCollectionConfig(collection);
  if (!config) {
    return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = config.update.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodIssue(parsed.error) }, { status: 400 });
  }

  try {
    const data = toDbData(config.fields, parsed.data);
    const row = await config.delegate.update({ where: { id }, data });
    return NextResponse.json({ item: config.serialize(row) });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    console.error(`[admin] Failed to update "${collection}/${id}"`, error);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

/** DELETE /api/admin/:collection/:id → { ok: true } */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collection, id } = await context.params;
  const config = getCollectionConfig(collection);
  if (!config) {
    return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 404 });
  }

  try {
    await config.delegate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    console.error(`[admin] Failed to delete "${collection}/${id}"`, error);
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
