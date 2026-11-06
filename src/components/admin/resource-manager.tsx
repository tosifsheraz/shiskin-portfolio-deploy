"use client";

/**
 * ============================================================
 * Generic CRUD screen for one configured collection.
 * Handles: list + skeleton, quick publish toggle, reorder,
 * delete confirm, and the create/edit dialog for every field
 * type defined in collections.ts.
 * ============================================================
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";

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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import {
  AdminApiError,
  adminFetch,
  getBool,
  getList,
  getString,
  jsonInit,
  uploadMediaFile,
  type AdminItem,
  type PublishStatus,
} from "./api";
import type { CollectionConfig, FieldDef } from "./collections";

/* ------------------------------------------------------------------ */
/* Form state                                                          */
/* ------------------------------------------------------------------ */

type FormValue = string | boolean | string[];
type FormState = Record<string, FormValue>;

const URL_PATTERN = /^https?:\/\/\S+$/;

function buildInitialState(config: CollectionConfig, item: AdminItem | null): FormState {
  const state: FormState = {};
  for (const field of config.fields) {
    if (item === null) {
      if (field.type === "boolean") state[field.name] = false;
      else if (field.type === "stringList") state[field.name] = [];
      else if (field.type === "select") state[field.name] = field.options?.[0] ?? "";
      else state[field.name] = "";
    } else if (field.type === "boolean") {
      state[field.name] = getBool(item, field.name);
    } else if (field.type === "stringList") {
      state[field.name] = getList(item, field.name);
    } else {
      state[field.name] = getString(item, field.name);
    }
  }
  return state;
}

function isNonEmptyString(value: FormValue): value is string {
  return typeof value === "string";
}

/* ------------------------------------------------------------------ */
/* Status badge                                                        */
/* ------------------------------------------------------------------ */

export function StatusBadge({ status }: { status: string }) {
  if (status === "published") {
    return (
      <Badge className="border-primary/30 bg-primary/10 text-primary" variant="outline">
        Published
      </Badge>
    );
  }
  if (status === "archived") {
    return <Badge variant="outline">Archived</Badge>;
  }
  return <Badge variant="secondary">Draft</Badge>;
}

/* ------------------------------------------------------------------ */
/* Sub-editors                                                         */
/* ------------------------------------------------------------------ */

function StringListField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<number>(-1);

  function updateRow(index: number, next: string) {
    onChange(value.map((row, i) => (i === index ? next : row)));
  }

  function addRow() {
    onChange([...value, ""]);
  }

  function removeRow(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function moveRow(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [row] = next.splice(index, 1);
    if (row === undefined) return;
    next.splice(target, 0, row);
    onChange(next);
  }

  function openUpload(index: number) {
    uploadTargetRef.current = index;
    fileInputRef.current?.click();
  }

  async function handleFiles(files: FileList | null) {
    const index = uploadTargetRef.current;
    const file = files?.[0];
    if (!file || index < 0 || index >= value.length) return;
    setUploadingIndex(index);
    try {
      const media = await uploadMediaFile(file);
      updateRow(index, media.url);
    } catch (error) {
      const message =
        error instanceof AdminApiError ? error.message : "Upload failed. Please try again.";
      alert(`Upload failed: ${message}`);
    } finally {
      setUploadingIndex(null);
      uploadTargetRef.current = -1;
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      {value.length === 0 && (
        <p className="text-sm text-muted-foreground">Nothing added yet.</p>
      )}
      {value.map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={row}
            onChange={(event) => updateRow(index, event.target.value)}
            placeholder={field.rowPlaceholder ?? "Add an item"}
            className="h-10"
            aria-label={`${field.label} item ${index + 1}`}
            inputMode={field.urlList ? "url" : undefined}
          />
          {field.imageRow && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0 sm:h-9 sm:w-9"
              onClick={() => openUpload(index)}
              disabled={uploadingIndex !== null}
              aria-label={`Upload image for ${field.label} item ${index + 1}`}
            >
              {uploadingIndex === index ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="size-4" aria-hidden="true" />
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive sm:h-9 sm:w-9"
            onClick={() => removeRow(index)}
            aria-label={`Remove ${field.label} item ${index + 1}`}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
          <div className="hidden flex-col gap-0.5 sm:flex">
            <button
              type="button"
              onClick={() => moveRow(index, -1)}
              className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              disabled={index === 0}
              aria-label={`Move ${field.label} item ${index + 1} up`}
            >
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => moveRow(index, 1)}
              className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              disabled={index === value.length - 1}
              aria-label={`Move ${field.label} item ${index + 1} down`}
            >
              <ArrowDown className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="h-10 sm:h-9" onClick={addRow}>
        <Plus className="size-4" aria-hidden="true" />
        {field.addLabel ?? "Add item"}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  );
}

function ImageField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string;
  onChange: (next: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const media = await uploadMediaFile(file);
      onChange(media.url);
    } catch (error) {
      const message =
        error instanceof AdminApiError ? error.message : "Upload failed. Please try again.";
      alert(`Upload failed: ${message}`);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        {value.length > 0 && (
          <img
            src={value}
            alt={`${field.label} preview`}
            className="size-20 shrink-0 rounded-md border border-border bg-muted object-cover"
          />
        )}
        <div className="flex-1 space-y-2">
          <Input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://… or upload a file"
            className="h-10"
            inputMode="url"
            aria-label={field.label}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 sm:h-9"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="size-4" aria-hidden="true" />
                  Upload
                </>
              )}
            </Button>
            {value.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10 text-muted-foreground hover:text-destructive sm:h-9"
                onClick={() => onChange("")}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  );
}

function EditorField({
  field,
  value,
  onChange,
  invalid,
}: {
  field: FieldDef;
  value: FormValue;
  onChange: (next: FormValue) => void;
  invalid: boolean;
}) {
  const id = `field-${field.name}`;

  function renderControl() {
    switch (field.type) {
      case "boolean":
        return (
          <div className="flex h-10 items-center">
            <Switch
              id={id}
              checked={value === true}
              onCheckedChange={(checked) => onChange(checked)}
              aria-label={field.label}
            />
          </div>
        );
      case "select": {
        const options = field.options ?? [];
        const current = isNonEmptyString(value) ? value : "";
        return (
          <Select value={current} onValueChange={(next) => onChange(next)}>
            <SelectTrigger id={id} className="h-10 w-full" aria-invalid={invalid}>
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
      case "textarea":
        return (
          <Textarea
            id={id}
            value={isNonEmptyString(value) ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            placeholder={field.placeholder}
            rows={field.rows ?? 3}
            aria-invalid={invalid}
          />
        );
      case "stringList":
        return (
          <StringListField
            field={field}
            value={Array.isArray(value) ? value : []}
            onChange={onChange}
          />
        );
      case "image":
        return (
          <ImageField
            field={field}
            value={isNonEmptyString(value) ? value : ""}
            onChange={onChange}
          />
        );
      case "number":
        return (
          <Input
            id={id}
            type="number"
            value={isNonEmptyString(value) ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            placeholder={field.placeholder}
            className="h-10"
            aria-invalid={invalid}
          />
        );
      default:
        return (
          <Input
            id={id}
            type="text"
            value={isNonEmptyString(value) ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            placeholder={field.placeholder}
            className="h-10"
            inputMode={field.url ? "url" : undefined}
            aria-invalid={invalid}
          />
        );
    }
  }

  const fullSpan =
    field.full ||
    field.type === "textarea" ||
    field.type === "stringList" ||
    field.type === "image";

  return (
    <div className={cn("space-y-1.5", fullSpan && "sm:col-span-2")}>
      <Label htmlFor={field.type === "boolean" ? undefined : id} className="text-sm font-medium">
        {field.label}
        {field.required && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}
      </Label>
      {renderControl()}
      {(field.help !== undefined || invalid) && (
        <p
          className={cn(
            "text-xs",
            invalid ? "font-medium text-destructive" : "text-muted-foreground",
          )}
        >
          {invalid
            ? field.type === "stringList"
              ? "Every filled row must be a valid http(s) URL."
              : field.url
                ? "Enter a valid http(s) URL."
                : "This field is required."
            : field.help}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

type ListResponse = { items: AdminItem[] };

export function ResourceManager({
  config,
  autoOpenNew,
  onConsumedAutoNew,
}: {
  config: CollectionConfig;
  /** Monotonic counter — increment to programmatically open the "new" editor. */
  autoOpenNew: number;
  /** Called once an auto-open was handled, so the parent can reset the counter. */
  onConsumedAutoNew: () => void;
}) {
  const { toast } = useToast();

  const [items, setItems] = useState<AdminItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminItem | null>(null);
  const [form, setForm] = useState<FormState>({});
  const [formStatus, setFormStatus] = useState<PublishStatus>("draft");
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handledAutoNewRef = useRef(0);

  /* ------------------------------ loading ------------------------------ */

  const loadItems = useCallback(async () => {
    setLoadError(null);
    setItems(null);
    try {
      const result = await adminFetch<ListResponse>(
        `/api/admin/${config.key}?includeDrafts=1`,
      );
      setItems(result.items);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return; // session expiry handled globally
      setLoadError(
        error instanceof AdminApiError ? error.message : "Failed to load items.",
      );
    }
  }, [config.key]);

  useEffect(() => {
    void loadItems();
  }, [loadItems, reloadTick]);

  /* --------------------------- auto-open new --------------------------- */

  useEffect(() => {
    if (autoOpenNew > handledAutoNewRef.current) {
      handledAutoNewRef.current = autoOpenNew;
      setEditingItem(null);
      setForm(buildInitialState(config, null));
      setFormStatus("draft");
      setInvalidFields(new Set());
      setEditorOpen(true);
      onConsumedAutoNew();
    }
  }, [autoOpenNew, config, onConsumedAutoNew]);

  /* ------------------------------ helpers ------------------------------ */

  function openCreate() {
    setEditingItem(null);
    setForm(buildInitialState(config, null));
    setFormStatus("draft");
    setInvalidFields(new Set());
    setEditorOpen(true);
  }

  function openEdit(item: AdminItem) {
    setEditingItem(item);
    setForm(buildInitialState(config, item));
    const status = item.status;
    setFormStatus(status === "archived" || status === "draft" ? status : "published");
    setInvalidFields(new Set());
    setEditorOpen(true);
  }

  function setField(name: string, value: FormValue) {
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  /* ------------------------------ saving ------------------------------ */

  function validate(): boolean {
    const invalid = new Set<string>();
    for (const field of config.fields) {
      const value = form[field.name];
      if (field.required) {
        if (field.type === "boolean") {
          // Booleans are never "missing".
        } else if (field.type === "stringList") {
          if (Array.isArray(value) && value.every((row) => row.trim().length === 0)) {
            invalid.add(field.name);
          }
        } else if (isNonEmptyString(value) && value.trim().length === 0) {
          invalid.add(field.name);
        }
      }
      if (field.url && isNonEmptyString(value) && value.trim().length > 0) {
        if (!URL_PATTERN.test(value.trim())) invalid.add(field.name);
      }
      if (field.type === "stringList" && field.urlList && Array.isArray(value)) {
        if (value.some((row) => row.trim().length > 0 && !URL_PATTERN.test(row.trim()))) {
          invalid.add(field.name);
        }
      }
    }
    setInvalidFields(invalid);
    return invalid.size === 0;
  }

  function buildPayload(): Record<string, unknown> {
    const payload: Record<string, unknown> = { status: formStatus };
    for (const field of config.fields) {
      const value = form[field.name];
      if (field.type === "boolean") {
        payload[field.name] = value === true;
      } else if (field.type === "stringList") {
        payload[field.name] = Array.isArray(value)
          ? value.map((row) => row.trim()).filter((row) => row.length > 0)
          : [];
      } else if (isNonEmptyString(value)) {
        const trimmed = value.trim();
        if (field.nullable && trimmed.length === 0) {
          payload[field.name] = null;
        } else {
          payload[field.name] = trimmed;
        }
      } else if (field.nullable) {
        payload[field.name] = null;
      }
    }
    return payload;
  }

  async function handleSave() {
    if (!validate()) {
      toast({
        title: "Check the highlighted fields",
        description: "Some required or invalid values need your attention.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload();
      if (editingItem === null) {
        await adminFetch(`/api/admin/${config.key}`, jsonInit("POST", payload));
        toast({ title: `${config.singular} created` });
      } else {
        await adminFetch(
          `/api/admin/${config.key}/${editingItem.id}`,
          jsonInit("PUT", payload),
        );
        toast({ title: `${config.singular} saved` });
      }
      setEditorOpen(false);
      await loadItems();
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: editingItem === null ? `Could not create ${config.singular.toLowerCase()}` : `Could not save ${config.singular.toLowerCase()}`,
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  /* --------------------------- row actions --------------------------- */

  async function togglePublish(item: AdminItem) {
    const nextStatus: PublishStatus = item.status === "published" ? "draft" : "published";
    setBusyId(item.id);
    try {
      await adminFetch(
        `/api/admin/${config.key}/${item.id}`,
        jsonInit("PUT", { status: nextStatus }),
      );
      toast({
        title: nextStatus === "published" ? "Published" : "Moved to drafts",
        description: getString(item, config.primaryField) || config.singular,
      });
      await loadItems();
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Action failed",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function moveItem(index: number, direction: -1 | 1) {
    if (items === null) return;
    const item = items[index];
    const neighbor = items[index + direction];
    if (!item || !neighbor) return;

    setBusyId(item.id);
    try {
      await adminFetch(
        `/api/admin/${config.key}/${item.id}`,
        jsonInit("PUT", { sortOrder: neighbor.sortOrder }),
      );
      await adminFetch(
        `/api/admin/${config.key}/${neighbor.id}`,
        jsonInit("PUT", { sortOrder: item.sortOrder }),
      );
      await loadItems();
    } catch (error) {
      if (!(error instanceof AdminApiError && error.status === 401)) {
        toast({
          title: "Could not reorder",
          description: error instanceof AdminApiError ? error.message : "Please try again.",
          variant: "destructive",
        });
      }
      await loadItems();
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (deleteTarget === null) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/${config.key}/${deleteTarget.id}`, { method: "DELETE" });
      toast({ title: `${config.singular} deleted` });
      setDeleteTarget(null);
      await loadItems();
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) return;
      toast({
        title: "Could not delete",
        description: error instanceof AdminApiError ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  }

  /* ------------------------------ render ------------------------------ */

  const editorTitle = editingItem === null ? `New ${config.singular.toLowerCase()}` : `Edit ${config.singular.toLowerCase()}`;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{config.title}</h2>
          <p className="text-sm text-muted-foreground">{config.description}</p>
        </div>
        <div className="flex items-center gap-3">
          {items !== null && (
            <span className="text-sm text-muted-foreground" aria-live="polite">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          )}
          <Button onClick={openCreate} className="h-10 sm:h-9">
            <Plus className="size-4" aria-hidden="true" />
            New {config.singular}
          </Button>
        </div>
      </div>

      {/* Error state */}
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

      {/* Loading skeleton */}
      {loadError === null && items === null && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <Card key={index}>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-6 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty state */}
      {items !== null && items.length === 0 && loadError === null && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <config.icon className="size-10 text-muted-foreground/60" aria-hidden="true" />
            <div>
              <p className="font-medium">No {config.title.toLowerCase()} yet</p>
              <p className="text-sm text-muted-foreground">
                Create your first {config.singular.toLowerCase()} — it appears on the site as
                soon as it is published.
              </p>
            </div>
            <Button variant="outline" onClick={openCreate} className="h-10 sm:h-9">
              <Plus className="size-4" aria-hidden="true" />
              New {config.singular}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Item list */}
      {items !== null && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((item, index) => {
            const primary = getString(item, config.primaryField) || "(untitled)";
            const busy = busyId === item.id;
            return (
              <li key={item.id}>
                <Card className="transition-colors hover:border-primary/40">
                  <CardContent className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-medium">{primary}</p>
                        <StatusBadge status={item.status} />
                        {config.key === "projects" && getBool(item, "featured") && (
                          <Badge variant="secondary">Featured</Badge>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>Position {item.sortOrder + 1}</span>
                        {config.metaFields.map((metaField) => {
                          const metaValue = getString(item, metaField);
                          return metaValue.length > 0 ? (
                            <span key={metaField} className="max-w-52 truncate">
                              {metaValue}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10 sm:h-9"
                        onClick={() => openEdit(item)}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        variant={item.status === "published" ? "secondary" : "outline"}
                        size="sm"
                        className="h-10 sm:h-9"
                        onClick={() => void togglePublish(item)}
                        disabled={busy}
                      >
                        {busy ? (
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        ) : item.status === "published" ? (
                          "Unpublish"
                        ) : (
                          "Publish"
                        )}
                      </Button>
                      <div className="flex flex-col sm:flex-row">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-10 sm:h-9 sm:w-9"
                          onClick={() => void moveItem(index, -1)}
                          disabled={busy || index === 0}
                          aria-label={`Move ${primary} up`}
                        >
                          <ArrowUp className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-10 sm:h-9 sm:w-9"
                          onClick={() => void moveItem(index, 1)}
                          disabled={busy || index === items.length - 1}
                          aria-label={`Move ${primary} down`}
                        >
                          <ArrowDown className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 text-muted-foreground hover:text-destructive sm:h-9 sm:w-9"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${primary}`}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {config.singular.toLowerCase()}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget !== null && getString(deleteTarget, config.primaryField).length > 0
                ? `"${getString(deleteTarget, config.primaryField)}" will be permanently removed from the site. This cannot be undone.`
                : "This item will be permanently removed from the site. This cannot be undone."}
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

      {/* Create / edit dialog */}
      <Dialog open={editorOpen} onOpenChange={(open) => !open && !saving && setEditorOpen(false)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editorTitle}</DialogTitle>
            <DialogDescription>
              {editingItem === null
                ? `Fill in the details below. New ${config.title.toLowerCase()} start as drafts until you publish them.`
                : "Update the details below and save your changes."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {config.fields.map((field) => (
              <EditorField
                key={field.name}
                field={field}
                value={form[field.name] ?? (field.type === "stringList" ? [] : "")}
                onChange={(next) => setField(field.name, next)}
                invalid={invalidFields.has(field.name)}
              />
            ))}
            <div className="space-y-1.5 sm:col-span-2 sm:w-1/2">
              <Label htmlFor="field-status" className="text-sm font-medium">
                Status
              </Label>
              <Select value={formStatus} onValueChange={(next) => setFormStatus(next as PublishStatus)}>
                <SelectTrigger id="field-status" className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft — hidden from the site</SelectItem>
                  <SelectItem value="published">Published — visible on the site</SelectItem>
                  <SelectItem value="archived">Archived — hidden, kept for reference</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)} disabled={saving} className="h-10 sm:h-9">
              Cancel
            </Button>
            <Button onClick={() => void handleSave()} disabled={saving} className="h-10 sm:h-9">
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : editingItem === null ? (
                `Create ${config.singular.toLowerCase()}`
              ) : (
                "Save changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
