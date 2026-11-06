"use client";

/**
 * ============================================================
 * Dashboard overview — welcome header, collection stat cards,
 * unread messages highlight, recent messages and quick actions.
 * ============================================================
 */

import { useEffect, useMemo, useState } from "react";
import { formatDistanceToNow, parseISO } from "date-fns";
import {
  ArrowRight,
  AlertTriangle,
  ImagePlus,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { AdminApiError, adminFetch, type AdminItem, type ContactMessage } from "./api";
import { COLLECTIONS, type AdminTab, type CollectionKey } from "./collections";

type ListResponse = { items: AdminItem[] };
type MessagesResponse = { items: ContactMessage[] };

type OverviewData = {
  counts: Record<string, number>;
  unreadMessages: number;
  recentMessages: ContactMessage[];
};

export function DashboardHome({
  onNavigate,
  onQuickNew,
}: {
  onNavigate: (tab: AdminTab) => void;
  onQuickNew: (collection: CollectionKey) => void;
}) {
  const { toast } = useToast();

  const [data, setData] = useState<OverviewData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadError(null);
      setData(null);
      try {
        const collectionResults = await Promise.all(
          COLLECTIONS.map(async (collection) => {
            const result = await adminFetch<ListResponse>(
              `/api/admin/${collection.key}?includeDrafts=1`,
            );
            return [collection.key, result.items.length] as const;
          }),
        );
        const messagesResult = await adminFetch<MessagesResponse>("/api/admin/messages");

        if (cancelled) return;
        const items = messagesResult.items;
        setData({
          counts: Object.fromEntries(collectionResults),
          unreadMessages: items.filter((message) => !message.read).length,
          recentMessages: [...items]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, 3),
        });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) return;
        setLoadError(
          error instanceof AdminApiError ? error.message : "Failed to load the overview.",
        );
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const totalItems = useMemo(() => {
    if (data === null) return 0;
    return COLLECTIONS.reduce((sum, collection) => sum + (data.counts[collection.key] ?? 0), 0);
  }, [data]);

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back, Tosif</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data !== null
              ? `You are managing ${totalItems} ${totalItems === 1 ? "item" : "items"} across ${COLLECTIONS.length} collections.`
              : "Loading your content overview…"}
          </p>
        </div>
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

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onQuickNew("projects")} className="h-10 sm:h-9">
          <Plus className="size-4" aria-hidden="true" />
          New project
        </Button>
        <Button variant="outline" onClick={() => onQuickNew("volunteering")} className="h-10 sm:h-9">
          <Plus className="size-4" aria-hidden="true" />
          New volunteering activity
        </Button>
        <Button variant="outline" onClick={() => onNavigate("media")} className="h-10 sm:h-9">
          <ImagePlus className="size-4" aria-hidden="true" />
          Open media library
        </Button>
      </div>

      {/* Stat cards */}
      {data === null && loadError === null ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="mt-2 h-7 w-10" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data !== null && (
            <>
              <Card
                className={cn(
                  "transition-colors hover:border-primary/50",
                  data.unreadMessages > 0 && "border-primary/50 bg-primary/[0.04]",
                )}
              >
                <button
                  type="button"
                  onClick={() => onNavigate("messages")}
                  className="w-full p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`${data.unreadMessages} unread messages — open Messages`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="size-3.5" aria-hidden="true" />
                    Unread messages
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-2xl font-semibold tabular-nums">
                      {data.unreadMessages}
                    </span>
                    {data.unreadMessages > 0 && (
                      <Badge className="border-primary/30 bg-primary/10 text-primary" variant="outline">
                        Action needed
                      </Badge>
                    )}
                  </div>
                </button>
              </Card>
              {COLLECTIONS.map((collection) => (
                <Card key={collection.key} className="transition-colors hover:border-primary/50">
                  <button
                    type="button"
                    onClick={() => onNavigate(collection.key)}
                    className="w-full p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`${data.counts[collection.key] ?? 0} ${collection.title} — open ${collection.title}`}
                  >
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <collection.icon className="size-3.5" aria-hidden="true" />
                      {collection.title}
                    </div>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                      {data.counts[collection.key] ?? 0}
                    </p>
                  </button>
                </Card>
              ))}
            </>
          )}
        </div>
      )}

      {/* Recent messages */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-base">Recent messages</CardTitle>
          <Button variant="ghost" size="sm" className="h-9" onClick={() => onNavigate("messages")}>
            View all
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </CardHeader>
        <CardContent>
          {data === null ? (
            <div className="space-y-3" aria-hidden="true">
              {[0, 1].map((index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : data.recentMessages.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No messages yet — inquiries from the contact form will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentMessages.map((message) => (
                <li key={message.id} className="flex items-center gap-3 py-3">
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      message.read ? "bg-muted-foreground/30" : "bg-primary",
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-sm", !message.read && "font-semibold")}>
                      {message.name}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {message.inquiryType}
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{message.message}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDistanceToNow(parseISO(message.createdAt), { addSuffix: true })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Hidden accessibility live region while loading */}
      {data === null && loadError === null && (
        <p className="sr-only" role="status">
          <Loader2 className="inline size-3" aria-hidden="true" />
          Loading dashboard statistics
        </p>
      )}
    </div>
  );
}
