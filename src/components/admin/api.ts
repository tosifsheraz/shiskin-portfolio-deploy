"use client";

/**
 * ============================================================
 * Shared API helpers + types for the admin dashboard (#/admin).
 * All requests use relative URLs (same-origin via the gateway).
 * ============================================================
 */

import { MEDIA_MIME_TYPES } from "@/lib/cms-validation";

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

/** Error thrown by adminFetch for any non-2xx / network failure. */
export class AdminApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

/**
 * Called whenever adminFetch receives a 401 (session expired / missing).
 * AdminApp registers a handler that flips the UI back to the login screen.
 */
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/* ------------------------------------------------------------------ */
/* Fetch helper                                                        */
/* ------------------------------------------------------------------ */

/** JSON request initializer (Content-Type + serialized body). */
export function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error: unknown }).error;
    if (typeof error === "string" && error.length > 0) return error;
  }
  return fallback;
}

/**
 * Authenticated admin fetch. JSON-decodes the response, converts 401 into
 * a session-expiry signal (handler + typed error), and surfaces API error
 * messages. Throws AdminApiError on failure.
 */
export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new AdminApiError("Network error — check your connection and try again.", 0);
  }

  if (response.status === 401) {
    unauthorizedHandler?.();
    throw new AdminApiError("Your session has expired. Please sign in again.", 401);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON body — treat as empty payload below.
  }

  if (!response.ok) {
    throw new AdminApiError(
      extractErrorMessage(payload, `Request failed (${response.status})`),
      response.status,
    );
  }

  return payload as T;
}

/* ------------------------------------------------------------------ */
/* Shared item types (match the admin serializers in src/lib/cms.ts)   */
/* ------------------------------------------------------------------ */

export type PublishStatus = "draft" | "published" | "archived";

export const PUBLISH_STATUSES: readonly PublishStatus[] = ["draft", "published", "archived"];

/**
 * A collection row as returned by GET /api/admin/:collection.
 * Multi-value fields (technologies, features, points, skills, images,
 * postLinks) arrive already parsed as string[]; nullable fields arrive as
 * string | null; common envelope: id / status / sortOrder / dates.
 */
export type AdminItem = {
  id: string;
  status: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
} & Record<string, unknown>;

export type MediaItem = {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  alt: string | null;
  url: string;
  createdAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  inquiryType: string;
  message: string;
  read: boolean;
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/* Field readers (defensive, no `any`)                                 */
/* ------------------------------------------------------------------ */

export function getString(item: AdminItem, key: string): string {
  const value = item[key];
  return typeof value === "string" ? value : "";
}

export function getBool(item: AdminItem, key: string): boolean {
  const value = item[key];
  return typeof value === "boolean" ? value : false;
}

export function getList(item: AdminItem, key: string): string[] {
  const value = item[key];
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === "string");
}

/* ------------------------------------------------------------------ */
/* Media upload (shared by media library + image fields in the editor) */
/* ------------------------------------------------------------------ */

export const MAX_MEDIA_BYTES = 3 * 1024 * 1024; // 3 MB decoded

export const ACCEPTED_IMAGE_MIMES: readonly string[] = MEDIA_MIME_TYPES;

export function isAcceptedImageMime(mime: string): boolean {
  return ACCEPTED_IMAGE_MIMES.includes(mime);
}

export function isAcceptedImageFile(file: File): boolean {
  // Some browsers report an empty / generic mime type; fall back to extension.
  if (isAcceptedImageMime(file.type)) return true;
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
}

function guessMimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

/**
 * Client-side validation + upload of one image file to /api/admin/media.
 * Returns the created MediaItem (with its serving URL).
 */
export async function uploadMediaFile(file: File): Promise<MediaItem> {
  if (!isAcceptedImageFile(file)) {
    throw new AdminApiError("Only PNG, JPEG, WebP, GIF or SVG images are allowed.", 400);
  }
  if (file.size > MAX_MEDIA_BYTES) {
    throw new AdminApiError("Image exceeds the 3MB size limit.", 413);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new AdminApiError("Could not read the selected file.", 0));
    reader.readAsDataURL(file);
  });

  const commaIndex = dataUrl.indexOf(",");
  const dataBase64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  if (dataBase64.length === 0) {
    throw new AdminApiError("Could not read the selected file.", 0);
  }

  const result = await adminFetch<{ item: MediaItem }>(
    "/api/admin/media",
    jsonInit("POST", {
      filename: file.name.slice(0, 255),
      mimeType: isAcceptedImageMime(file.type) ? file.type : guessMimeFromName(file.name),
      dataBase64,
      alt: null,
    }),
  );
  return result.item;
}
