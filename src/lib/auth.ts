/**
 * ============================================================
 * Admin authentication — password check, signed session tokens,
 * and in-memory login rate limiting.
 * ============================================================
 * Session tokens are `base64url(payload).base64url(HMAC-SHA256)`.
 * The payload is `{ exp: number }` (epoch ms). There are no
 * external dependencies — everything is built on node:crypto.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "cee_admin_session";

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days


function resolveAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 16) {
    throw new Error(
      "ADMIN_PASSWORD must be configured and contain at least 16 characters."
    );
  }

  return password;
}

/** The active admin password, supplied through the environment. */
export function getAdminPassword(): string {
  return resolveAdminPassword();
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be configured and contain at least 32 characters."
    );
  }

  return secret;
}


/* ------------------------------------------------------------------ */
/* Token helpers                                                       */
/* ------------------------------------------------------------------ */

function base64UrlEncode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string): string | null {
  try {
    return Buffer.from(value, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function constantTimeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "utf8");
  const bufferB = Buffer.from(b, "utf8");
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

function createToken(): string {
  const payload = JSON.stringify({
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  });
  const encoded = base64UrlEncode(payload);
  return `${encoded}.${signPayload(encoded)}`;
}

function verifyToken(token: string | undefined): boolean {
  if (typeof token !== "string" || token.length === 0) return false;

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) return false;

  const payload = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  if (!constantTimeEqual(signature, signPayload(payload))) return false;

  const decoded = base64UrlDecode(payload);
  if (decoded === null) return false;

  try {
    const parsed: unknown = JSON.parse(decoded);
    if (typeof parsed !== "object" || parsed === null) return false;
    const exp = (parsed as { exp?: unknown }).exp;
    return typeof exp === "number" && Number.isFinite(exp) && exp > Date.now();
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** Cookie attributes used when setting (and clearing) the session cookie. */
export function sessionCookieOptions(): {
  httpOnly: true;
  sameSite: "lax";
  path: "/";
  maxAge: number;
  secure: boolean;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  };
}

/** True when the current request carries a valid, unexpired admin session. */
export async function requireAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

/** Create a fresh session token (to be stored in the session cookie). */
export async function createSession(): Promise<string> {
  return createToken();
}

/* ------------------------------------------------------------------ */
/* Login rate limiting — in-memory, per IP                             */
/* Max 5 failed attempts per 15-minute window → caller returns 429.    */
/* ------------------------------------------------------------------ */

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

const failedLogins = new Map<string, { count: number; resetAt: number }>();

/** True when `ip` is still allowed to attempt a login. */
export function checkRateLimit(ip: string): boolean {
  const entry = failedLogins.get(ip);
  if (!entry) return true;
  if (entry.resetAt <= Date.now()) {
    failedLogins.delete(ip);
    return true;
  }
  return entry.count < MAX_FAILED_ATTEMPTS;
}

/** Record a failed login attempt for `ip`. */
export function recordFailure(ip: string): void {
  const now = Date.now();
  const entry = failedLogins.get(ip);
  if (!entry || entry.resetAt <= now) {
    failedLogins.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

/** Clear recorded failures for `ip` (e.g. after a successful login). */
export function clearFailures(ip: string): void {
  failedLogins.delete(ip);
}
