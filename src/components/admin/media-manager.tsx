"use client";

/**
 * ============================================================
 * Media library — upload images (drag & drop or browse), browse
 * the grid, copy serving URLs, delete assets.
 * ============================================================
 */

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { AlertTriangle, Check, Copy, ImagePlus, Loader2, RotateCcw, Trash2 } from "lucide-react";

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

import {
  AdminApiError,
  MAX_MEDIA_BYTES,
  adminFetch,
  isAcceptedImageFile,
  uploadMediaFile,
  type MediaItem,
} from "./api";

type MediaResponse = { items: MediaItem[] };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function MediaManager() {
  const { toast } = useToast();

  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setLoadError(null);
    setItems(null);
    try {
      const result = await adminFetch<MediaResponse>("/api/admin/media");
      setItems(result.items);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      setLoadError(error instanceof AdminApiError ? error.message : "Failed to load media.");
    }
  }, []);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia, reloadTick]);

  async function uploadFile(file: File | undefined) {
    if (!file || uploading) return;
    if (!isAcceptedImageFile(file)) {
      toast({
        title: "Unsupported file type",
        description: "Only PNG, JPEG, WebP, GIF or SVG images are allowed.",
        variant: "destructive",
      });
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      toast({
        title: "Image too large",
        description: "Images must be 3MB or smaller.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const media = await uploadMediaFile(file);
      setItems((previous) => (previous === null ? previous : [media, ...previous]));
      toast({ title: "Image uploaded", description: media.filename });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Upload failed",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    void uploadFile(event.dataTransfer.files?.[0]);
  }

  async function copyUrl(item: MediaItem) {
    const absolute = `${window.location.origin}${item.url}`;
    try {
      await navigator.clipboard.writeText(absolute);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((current) => (current === item.id ? null : current)), 1500);
      toast({ title: "URL copied", description: absolute });
    } catch {
      toast({
        title: "Could not copy",
        description: "Your browser blocked clipboard access. Copy the URL manually.",
        variant: "destructive",
      });
    }
  }

  async function confirmDelete() {
    if (deleteTarget === null) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/media/${deleteTarget.id}`, { method: "DELETE" });
      setItems((previous) =>
        previous === null ? previous : previous.filter((entry) => entry.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      toast({ title: "Image deleted" });
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Could not delete image",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Media library</h2>
          <p className="text-sm text-muted-foreground">
            Images uploaded here can be used across projects and volunteering posts.
          </p>
        </div>
        {items !== null && (
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {items.length} {items.length === 1 ? "image" : "images"}
          </span>
        )}
      </div>

      {/* Upload card */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload an image: click or drag and drop"
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => handleDrop(event)}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors",
          dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
        )}
      >
        {uploading ? (
          <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
        ) : (
          <ImagePlus className="size-8 text-muted-foreground" aria-hidden="true" />
        )}
        <p className="font-medium">{uploading ? "Uploading…" : "Upload an image"}</p>
        <p className="text-sm text-muted-foreground">
          Drag &amp; drop or click to browse · PNG, JPEG, WebP, GIF or SVG · up to 3MB
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
          className="hidden"
          onChange={(event) => void uploadFile(event.target.files?.[0])}
          aria-hidden="true"
          tabIndex={-1}
        />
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

      {loadError === null && items === null && (
        <div
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          aria-hidden="true"
        >
          {[0, 1, 2, 3].map((index) => (
            <Card key={index}>
              <CardContent className="space-y-3 p-3">
                <Skeleton className="aspect-square w-full rounded-md" />
                <Skeleton className="h-3 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {items !== null && items.length === 0 && loadError === null && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <ImagePlus className="size-10 text-muted-foreground/60" aria-hidden="true" />
            <div>
              <p className="font-medium">No images yet</p>
              <p className="text-sm text-muted-foreground">
                Upload your first image above — then attach it to any project or activity.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {items !== null && items.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="h-full overflow-hidden">
                <CardContent className="space-y-2 p-3">
                  <div className="aspect-square w-full overflow-hidden rounded-md border border-border bg-muted">
                    <img
                      src={item.url}
                      alt={item.alt ?? item.filename}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  </div>
                  <p className="truncate text-sm font-medium" title={item.filename}>
                    {item.filename}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatSize(item.size)}</span>
                    <Badge variant="outline" className="px-1.5 py-0 text-[10px] uppercase">
                      {item.mimeType.replace("image/", "")}
                    </Badge>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 flex-1 sm:h-9"
                      onClick={() => void copyUrl(item)}
                      aria-label={`Copy URL for ${item.filename}`}
                    >
                      {copiedId === item.id ? (
                        <Check className="size-4 text-primary" aria-hidden="true" />
                      ) : (
                        <Copy className="size-4" aria-hidden="true" />
                      )}
                      {copiedId === item.id ? "Copied" : "Copy URL"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive sm:h-9 sm:w-9"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.filename}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this image?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget !== null
                ? `"${deleteTarget.filename}" will be permanently removed. Places that use it (projects, activities) will lose the image. This cannot be undone.`
                : "This image will be permanently removed. This cannot be undone."}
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
