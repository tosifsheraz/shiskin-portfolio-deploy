import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * GET /api/media/:id — PUBLIC endpoint serving a stored media asset.
 * Returns the raw image bytes with long-lived immutable caching.
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  try {
    const asset = await db.mediaAsset.findUnique({ where: { id } });
    if (!asset) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    const buffer = Buffer.from(asset.data, "base64");
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error(`[media] Failed to serve media asset "${id}"`, error);
    return NextResponse.json({ error: "Failed to load media" }, { status: 500 });
  }
}
