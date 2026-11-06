import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { SETTINGS_ALLOWLIST } from "@/lib/cms";
import { firstZodIssue, settingsPutSchema } from "@/lib/cms-validation";

const allowlistedKeys = SETTINGS_ALLOWLIST as readonly string[];

/** GET /api/admin/settings → { settings: Record<string, string> } */
export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await db.siteSetting.findMany();
    const settings: Record<string, string> = {};
    for (const row of rows) {
      if (allowlistedKeys.includes(row.key)) {
        settings[row.key] = row.value;
      }
    }
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("[admin] Failed to load settings", error);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

/**
 * PUT /api/admin/settings
 * Body: { settings: Record<string, string> }
 * Only allowlisted keys are persisted; unknown keys are ignored.
 */
export async function PUT(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = settingsPutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodIssue(parsed.error) }, { status: 400 });
  }

  const entries = Object.entries(parsed.data.settings).filter(([key]) =>
    allowlistedKeys.includes(key)
  );

  try {
    for (const [key, value] of entries) {
      await db.siteSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }

    const rows = await db.siteSetting.findMany();
    const settings: Record<string, string> = {};
    for (const row of rows) {
      if (allowlistedKeys.includes(row.key)) {
        settings[row.key] = row.value;
      }
    }
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("[admin] Failed to save settings", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
