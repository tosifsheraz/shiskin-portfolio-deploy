"use client";

/**
 * ============================================================
 * Contact messages inbox — read/reply/delete visitor messages
 * submitted through the site's contact form.
 * ============================================================
 */

import { useCallback, useEffect, useState } from "react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { AlertTriangle, Inbox, Loader2, MailOpen, RotateCcw, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { AdminApiError, adminFetch, jsonInit, type ContactMessage } from "./api";

type MessagesResponse = { items: ContactMessage[] };

function relativeDate(iso: string): string {
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return iso;
  }
}

/** Unread first, newest first within each group. */
function sortMessages(items: ContactMessage[]): ContactMessage[] {
  return [...items].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function MessagesManager() {
  const { toast } = useToast();

  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMessages = useCallback(async () => {
    setLoadError(null);
    setMessages(null);
    try {
      const result = await adminFetch<MessagesResponse>("/api/admin/messages");
      setMessages(sortMessages(result.items));
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      setLoadError(error instanceof AdminApiError ? error.message : "Failed to load messages.");
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages, reloadTick]);

  async function toggleRead(message: ContactMessage) {
    setBusyId(message.id);
    try {
      await adminFetch(
        `/api/admin/messages/${message.id}`,
        jsonInit("PATCH", { read: !message.read }),
      );
      setMessages((previous) =>
        previous === null
          ? previous
          : sortMessages(
              previous.map((entry) =>
                entry.id === message.id ? { ...entry, read: !message.read } : entry,
              ),
            ),
      );
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Could not update message",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (deleteTarget === null) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/messages/${deleteTarget.id}`, { method: "DELETE" });
      setMessages((previous) =>
        previous === null ? previous : previous.filter((entry) => entry.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      toast({ title: "Message deleted" });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Could not delete message",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  }

  const unreadCount = messages?.filter((message) => !message.read).length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Messages</h2>
          <p className="text-sm text-muted-foreground">
            Inquiries sent through the contact form on your site.
          </p>
        </div>
        {messages !== null && (
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {unreadCount > 0 ? (
              <span className="font-medium text-primary">{unreadCount} unread</span>
            ) : (
              "All read"
            )}
            {" · "}
            {messages.length} {messages.length === 1 ? "message" : "messages"}
          </span>
        )}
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

      {loadError === null && messages === null && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1].map((index) => (
            <Card key={index}>
              <CardContent className="space-y-3 p-4">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {messages !== null && messages.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <Inbox className="size-10 text-muted-foreground/60" aria-hidden="true" />
            <div>
              <p className="font-medium">No messages yet</p>
              <p className="text-sm text-muted-foreground">
                When visitors submit the contact form, their inquiries appear here.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {messages !== null && messages.length > 0 && (
        <ul className="space-y-3">
          {messages.map((message) => {
            const busy = busyId === message.id;
            return (
              <li key={message.id}>
                <Card
                  className={cn(
                    "transition-colors",
                    !message.read && "border-primary/40 bg-primary/[0.03]",
                  )}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn("font-medium", !message.read && "font-semibold")}>
                        {message.name}
                      </p>
                      <Badge
                        variant="outline"
                        className="border-primary/30 bg-primary/10 text-primary"
                      >
                        {message.inquiryType}
                      </Badge>
                      {!message.read && <Badge variant="secondary">New</Badge>}
                      <span className="ml-auto text-xs text-muted-foreground">
                        {relativeDate(message.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm">
                      <a
                        href={`mailto:${message.email}`}
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        {message.email}
                      </a>
                    </p>
                    <p
                      className={cn(
                        "whitespace-pre-wrap rounded-md bg-muted/60 p-3 text-sm leading-relaxed",
                        !message.read && "font-medium",
                      )}
                    >
                      {message.message}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10 sm:h-9"
                        onClick={() => void toggleRead(message)}
                        disabled={busy}
                      >
                        {busy ? (
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <MailOpen className="size-4" aria-hidden="true" />
                        )}
                        {message.read ? "Mark unread" : "Mark read"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-10 text-muted-foreground hover:text-destructive sm:h-9"
                        onClick={() => setDeleteTarget(message)}
                        aria-label={`Delete message from ${message.name}`}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget !== null
                ? `The message from ${deleteTarget.name} (${deleteTarget.email}) will be permanently deleted. This cannot be undone.`
                : "This message will be permanently deleted."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Deleting…
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
