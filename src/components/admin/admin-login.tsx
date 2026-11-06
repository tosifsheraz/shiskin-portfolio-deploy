"use client";

/**
 * ============================================================
 * Admin login screen — password gate for the #/admin dashboard.
 * Uses raw fetch (not adminFetch) because 401/429 are expected
 * responses here, not session-expiry signals.
 * ============================================================
 */

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginError = "incorrect" | "rate-limited" | "network" | "generic" | null;

const ERROR_COPY: Record<Exclude<LoginError, null>, string> = {
  incorrect: "Incorrect password. Please try again.",
  "rate-limited": "Too many attempts — try again in ~15 minutes.",
  network: "Network error — check your connection and try again.",
  generic: "Something went wrong. Please try again.",
};

export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<LoginError>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || password.length === 0) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        setPassword("");
        onSuccess();
        return;
      }

      if (response.status === 401) {
        setError("incorrect");
      } else if (response.status === 429) {
        setError("rate-limited");
      } else {
        setError("generic");
      }
    } catch {
      setError("network");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-sm border-border/80 shadow-lg">
        <CardHeader className="items-center text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl font-semibold">Admin dashboard</CardTitle>
          <CardDescription>
            Private area — sign in with the site owner password to manage content.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  autoFocus
                  required
                  minLength={1}
                  className="h-11 pr-11"
                  aria-invalid={error !== null}
                  aria-describedby={error !== null ? "admin-login-error" : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {error !== null && (
                <p id="admin-login-error" role="alert" className="text-sm text-destructive">
                  {ERROR_COPY[error]}
                </p>
              )}
            </div>
            <Button type="submit" className="h-11 w-full" disabled={submitting || password.length === 0}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
