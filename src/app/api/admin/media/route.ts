import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { MediaAsset } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { firstZodIssue, mediaPostSchema } from "@/lib/cms-validation";

const MAX_MEDIA_BYTES = 3 * 1024 * 1024; // 3 MB decoded

/** Public list shape — NEVER includes the base64 `data` payload. */
function toMediaItem(asset: MediaAsset) {
  return {
    id: asset.id,
    filename: asset.filename,
    mimeType: asset.mimeType,
    size: asset.size,
    alt: asset.alt,
    url: `/api/media/${asset.id}`,
    createdAt: asset.createdAt.toISOString(),
  };
}

/**
 * Strip an optional `data:<mime>;base64,` prefix some clients send,
 * remove whitespace, and decode. Returns null for undecodable input.
 */
function decodeBase64Payload(value: string): Buffer | null {
  let base64 = value.trim();
  if (base64.startsWith("data:")) {
    const commaIndex = base64.indexOf(",");
    base64 = commaIndex >= 0 ? base64.slice(commaIndex + 1) : "";
  }
  base64 = base64.replace(/\s+/g, "");
  if (base64.length === 0) return null;

  const buffer = Buffer.from(base64, "base64");
  if (buffer.byteLength === 0) return null;

  // Round-trip check guards against corrupted / non-base64 payloads.
  const normalizedInput = base64.replace(/=+$/, "");
  const normalizedOutput = buffer.toString("base64").replace(/=+$/, "");
  if (normalizedInput !== normalizedOutput) return null;

  return buffer;
}

/** GET /api/admin/media → { items: [{ id, filename, mimeType, size, alt, url, createdAt }] } */
export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const assets = await db.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items: assets.map(toMediaItem) });
  } catch (error) {
    console.error("[admin] Failed to list media", error);
    return NextResponse.json({ error: "Failed to load media" }, { status: 500 });
  }
}

/**
 * POST /api/admin/media
 * Body: { filename, mimeType, dataBase64, alt? }
 * Allowed mime types: PNG, JPEG, WebP, GIF, SVG. Max 3 MB decoded.
 */
export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = mediaPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodIssue(parsed.error) }, { status: 400 });
  }

  const buffer = decodeBase64Payload(parsed.data.dataBase64);
  if (!buffer) {
    return NextResponse.json({ error: "Invalid base64 image data" }, { status: 400 });
  }
  if (buffer.byteLength > MAX_MEDIA_BYTES) {
    return NextResponse.json(
      { error: "Image exceeds the 3MB size limit" },
      { status: 413 }
    );
  }

  try {
    const asset = await db.mediaAsset.create({
      data: {
        filename: parsed.data.filename,
        mimeType: parsed.data.mimeType,
        size: buffer.byteLength,
        data: buffer.toString("base64"),
        alt: parsed.data.alt ?? null,
      },
    });
    return NextResponse.json({ item: toMediaItem(asset) });
  } catch (error) {
    console.error("[admin] Failed to store media asset", error);
    return NextResponse.json({ error: "Failed to store media" }, { status: 500 });
  }
}
