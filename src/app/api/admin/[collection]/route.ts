import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getCollectionConfig, toDbData } from "@/lib/cms";
import { firstZodIssue } from "@/lib/cms-validation";

type RouteContext = { params: Promise<{ collection: string }> };

/**
 * GET /api/admin/:collection        → { items: [...] }
 * Accepts ?includeDrafts=1 to include non-published rows;
 * without it, only status === "published" rows are returned.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collection } = await context.params;
  const config = getCollectionConfig(collection);
  if (!config) {
    return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 404 });
  }

  const includeDrafts = request.nextUrl.searchParams.get("includeDrafts") === "1";

  try {
    const rows = await config.delegate.findMany({
      where: includeDrafts ? undefined : { status: "published" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ items: rows.map((row) => config.serialize(row)) });
  } catch (error) {
    console.error(`[admin] Failed to list collection "${collection}"`, error);
    return NextResponse.json({ error: "Failed to load items" }, { status: 500 });
  }
}

/**
 * POST /api/admin/:collection       → { item: {...} }
 * Creates a row; when sortOrder is omitted it is appended at the end
 * of the collection (max existing sortOrder + 1).
 */
export async function POST(request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collection } = await context.params;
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

  const parsed = config.create.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodIssue(parsed.error) }, { status: 400 });
  }

  try {
    const data = toDbData(config.fields, parsed.data);
    if (typeof data.sortOrder !== "number") {
      const last = await config.delegate.findFirst({ orderBy: [{ sortOrder: "desc" }] });
      const maxSortOrder = last && typeof last.sortOrder === "number" ? last.sortOrder : -1;
      data.sortOrder = maxSortOrder + 1;
    }
    const row = await config.delegate.create({ data });
    return NextResponse.json({ item: config.serialize(row) });
  } catch (error) {
    console.error(`[admin] Failed to create item in "${collection}"`, error);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}
