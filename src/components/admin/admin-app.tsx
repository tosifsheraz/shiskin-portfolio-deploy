"use client";

/**
 * ============================================================
 * Admin dashboard shell — auth gate, navigation (sidebar on
 * desktop, horizontal tabs on mobile) and content switching.
 * ============================================================
 */

import { useCallback, useEffect, useState } from "react";
import {
  Images,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  ExternalLink,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { AdminLogin } from "./admin-login";
import { DashboardHome } from "./dashboard-home";
import { MediaManager } from "./media-manager";
import { MessagesManager } from "./messages-manager";
import { ResourceManager } from "./resource-manager";
import { SettingsManager } from "./settings-manager";
import { adminFetch, setUnauthorizedHandler } from "./api";
import { COLLECTIONS, getCollectionConfig, type AdminTab } from "./collections";

/* ------------------------------------------------------------------ */
/* Navigation model                                                    */
/* ------------------------------------------------------------------ */

type NavItem = { key: AdminTab; label: string; icon: LucideIcon };

const OVERVIEW_ITEM: NavItem = { key: "home", label: "Overview", icon: LayoutDashboard };
const SITE_ITEMS: readonly NavItem[] = [
  { key: "messages", label: "Messages", icon: Inbox },
  { key: "media", label: "Media library", icon: Images },
  { key: "settings", label: "Site settings", icon: Settings },
];

const TAB_TITLES: Record<AdminTab, string> = {
  home: "Overview",
  projects: "Projects",
  services: "Services",
  volunteering: "Volunteering",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  testimonials: "Testimonials",
  socials: "Social links",
  messages: "Messages",
  media: "Media library",
  settings: "Site settings",
};

const CONTENT_ITEMS: readonly NavItem[] = COLLECTIONS.map((collection) => ({
  key: collection.key,
  label: collection.title,
  icon: collection.icon,
}));

type AuthState = "loading" | "signed-out" | "signed-in";

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

export function AdminApp({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();

  const [authState, setAuthState] = useState<AuthState>("loading");
  const [activeTab, setActiveTab] = useState<AdminTab>("home");
  const [newTriggers, setNewTriggers] = useState<Partial<Record<string, number>>>({});
  const [loggingOut, setLoggingOut] = useState(false);

  /* Global 401 handling — any adminFetch 401 flips back to the login screen. */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthState("signed-out");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  /* Initial session check. */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await adminFetch<{ authenticated: boolean }>("/api/admin/me");
        if (!cancelled) setAuthState("signed-in");
      } catch {
        if (!cancelled) setAuthState("signed-out");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleQuickNew = useCallback((collection: string) => {
    setActiveTab(collection as AdminTab);
    setNewTriggers((previous) => ({
      ...previous,
      [collection]: (previous[collection] ?? 0) + 1,
    }));
  }, []);

  const resetNewTrigger = useCallback((collection: string) => {
    setNewTriggers((previous) => ({ ...previous, [collection]: 0 }));
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Even if the request fails, drop the local session view.
    }
    setLoggingOut(false);
    setAuthState("signed-out");
    toast({ title: "Signed out" });
  }

  /* ------------------------------ auth gate ------------------------------ */

  if (authState === "loading") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background text-foreground">
        <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Checking your session…</p>
      </div>
    );
  }

  if (authState === "signed-out") {
    return <AdminLogin onSuccess={() => setAuthState("signed-in")} />;
  }

  const collectionConfig = getCollectionConfig(activeTab);

  const navButton = (item: NavItem) => {
    const active = activeTab === item.key;
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => setActiveTab(item.key)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-11 w-full shrink-0 items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active ? "bg-primary text-primary-foreground" : "text-background/75 hover:bg-background/10 hover:text-background",
        )}
      >
        <item.icon className="size-4 shrink-0" aria-hidden="true" />
        {item.label}
      </button>
    );
  };

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* ------------------------------ Desktop sidebar ------------------------------ */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-foreground text-background lg:flex">
        <div className="flex items-center gap-2.5 px-4 py-4">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Portfolio CMS</p>
            <p className="text-xs text-background/60">Admin dashboard</p>
          </div>
        </div>
        <Separator className="bg-background/15" />
        <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto p-3">
          {navButton(OVERVIEW_ITEM)}
          <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-background/50">
            Content
          </p>
          {CONTENT_ITEMS.map(navButton)}
          <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-background/50">
            Site
          </p>
          {SITE_ITEMS.map(navButton)}
        </nav>
        <Separator className="bg-background/15" />
        <div className="space-y-1 p-3">
          <Button
            variant="ghost"
            onClick={onClose}
            className="h-11 w-full justify-start text-background/75 hover:bg-background/10 hover:text-background"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            View site
          </Button>
          <Button
            variant="ghost"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="h-11 w-full justify-start text-background/75 hover:bg-background/10 hover:text-background"
          >
            {loggingOut ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="size-4" aria-hidden="true" />
            )}
            Sign out
          </Button>
        </div>
      </aside>

      {/* ------------------------------ Main column ------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header + tabs */}
        <header className="sticky top-0 z-40 bg-foreground text-background lg:hidden">
          <div className="flex items-center gap-2 px-4 py-3">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">
              {TAB_TITLES[activeTab]}
            </h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="View site"
              className="size-10 text-background/75 hover:bg-background/10 hover:text-background"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              aria-label="Sign out"
              className="size-10 text-background/75 hover:bg-background/10 hover:text-background"
            >
              {loggingOut ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>
          <nav
            aria-label="Admin sections"
            className="flex gap-1 overflow-x-auto px-2 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[OVERVIEW_ITEM, ...CONTENT_ITEMS, ...SITE_ITEMS].map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-background/75 hover:bg-background/10 hover:text-background",
                  )}
                >
                  <item.icon className="size-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeTab === "home" && (
            <DashboardHome onNavigate={setActiveTab} onQuickNew={handleQuickNew} />
          )}
          {activeTab === "messages" && <MessagesManager />}
          {activeTab === "media" && <MediaManager />}
          {activeTab === "settings" && <SettingsManager />}
          {collectionConfig !== undefined && (
            <ResourceManager
              key={collectionConfig.key}
              config={collectionConfig}
              autoOpenNew={newTriggers[collectionConfig.key] ?? 0}
              onConsumedAutoNew={() => resetNewTrigger(collectionConfig.key)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
