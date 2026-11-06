"use client";

/**
 * ============================================================
 * Site settings — the 5 allowlisted keys rendered as a simple
 * owner-friendly form (GET/PUT /api/admin/settings).
 * ============================================================
 */

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, RotateCcw, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

import { AdminApiError, adminFetch, jsonInit } from "./api";

type SettingsResponse = { settings: Record<string, string> };

type SettingField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "email";
  help: string;
  placeholder: string;
};

const SETTING_FIELDS: readonly SettingField[] = [
  {
    key: "heroHeadline",
    label: "Hero headline",
    type: "text",
    help: "The large headline at the top of your homepage.",
    placeholder: "e.g. Cloud & DevOps leadership, on the record.",
  },
  {
    key: "announcement",
    label: "Announcement",
    type: "text",
    help: "Short banner message shown at the top of the site. Leave empty to hide it.",
    placeholder: "e.g. Now booking Q3 cloud migration projects",
  },
  {
    key: "metaTitle",
    label: "Browser tab title",
    type: "text",
    help: "The page title shown in browser tabs and search results.",
    placeholder: "e.g. Tosif — Cloud & DevOps Leader",
  },
  {
    key: "metaDescription",
    label: "Search description",
    type: "textarea",
    help: "A one or two sentence summary of the site used by search engines.",
    placeholder: "e.g. Portfolio of an entrepreneur and cloud architect…",
  },
  {
    key: "contactEmail",
    label: "Contact email",
    type: "email",
    help: "Where inquiries from the contact form notifications are directed.",
    placeholder: "e.g. hello@example.com",
  },
];

type FormState = Record<string, string>;

export function SettingsManager() {
  const { toast } = useToast();

  const [values, setValues] = useState<FormState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoadError(null);
    setValues(null);
    try {
      const result = await adminFetch<SettingsResponse>("/api/admin/settings");
      setValues({
        heroHeadline: result.settings.heroHeadline ?? "",
        announcement: result.settings.announcement ?? "",
        metaTitle: result.settings.metaTitle ?? "",
        metaDescription: result.settings.metaDescription ?? "",
        contactEmail: result.settings.contactEmail ?? "",
      });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      setLoadError(error instanceof AdminApiError ? error.message : "Failed to load settings.");
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings, reloadTick]);

  async function handleSave() {
    if (values === null || saving) return;
    setSaving(true);
    try {
      const result = await adminFetch<SettingsResponse>(
        "/api/admin/settings",
        jsonInit("PUT", { settings: values }),
      );
      setValues({
        heroHeadline: result.settings.heroHeadline ?? "",
        announcement: result.settings.announcement ?? "",
        metaTitle: result.settings.metaTitle ?? "",
        metaDescription: result.settings.metaDescription ?? "",
        contactEmail: result.settings.contactEmail ?? "",
      });
      toast({ title: "Settings saved", description: "Changes are live on the site." });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Could not save settings",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Site settings</h2>
        <p className="text-sm text-muted-foreground">
          Global text and contact details used across the site.
        </p>
      </div>

      {loadError !== null && (
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" onClick={() => setReloadTick((tick) => tick + 1)}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {loadError === null && values === null && (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-5">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {values !== null && loadError === null && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">General</CardTitle>
            <CardDescription>
              These values are applied immediately after saving.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSave();
              }}
            >
              {SETTING_FIELDS.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={`setting-${field.key}`}>{field.label}</Label>
                  {field.type === "textarea" ? (
                    <Textarea
                      id={`setting-${field.key}`}
                      value={values[field.key] ?? ""}
                      onChange={(event) =>
                        setValues((previous) =>
                          previous === null ? previous : { ...previous, [field.key]: event.target.value },
                        )
                      }
                      placeholder={field.placeholder}
                      rows={2}
                    />
                  ) : (
                    <Input
                      id={`setting-${field.key}`}
                      type={field.type}
                      value={values[field.key] ?? ""}
                      onChange={(event) =>
                        setValues((previous) =>
                          previous === null ? previous : { ...previous, [field.key]: event.target.value },
                        )
                      }
                      placeholder={field.placeholder}
                      className="h-10"
                    />
                  )}
                  <p className="text-xs text-muted-foreground">{field.help}</p>
                </div>
              ))}
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving} className="h-10 sm:h-9">
                  {saving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save className="size-4" aria-hidden="true" />
                      Save settings
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
