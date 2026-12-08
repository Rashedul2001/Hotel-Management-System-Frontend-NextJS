"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Loader2,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppSelect } from "@/components/ui/app-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { errorToast, successToast } from "@/components/ui/toast";
import {
  createKnowledgeEntry,
  deleteKnowledgeEntry,
  getAllKnowledgeEntries,
  toggleKnowledgeEntryPublish,
  updateKnowledgeEntry,
  type KnowledgeAudience,
  type KnowledgeEntry,
  type KnowledgeEntryType,
  type UpsertKnowledgeEntryInput,
} from "@/lib/knowledge-api";
import { cn } from "@/lib/utils";

const TYPE_OPTIONS: Array<{ value: KnowledgeEntryType; label: string }> = [
  { value: "Faq", label: "FAQ (Public Questions)" },
  { value: "Terms", label: "Terms & Cancellation Policy" },
  { value: "Privacy", label: "Privacy Policy" },
  { value: "Policy", label: "Hotel Policy / Internal SOP" },
];

const AUDIENCE_OPTIONS: Array<{ value: KnowledgeAudience; label: string }> = [
  { value: "Public", label: "Public (Visitors, Guests & Chatbot)" },
  { value: "Staff", label: "Staff Only (Internal PMS & Staff Chatbot)" },
];

const EMPTY_FORM: UpsertKnowledgeEntryInput = {
  entryType: "Faq",
  category: "Check-In & Policies",
  title: "",
  content: "",
  summary: "",
  audience: "Public",
  displayOrder: 1,
  isPublished: true,
};

function getTypeBadgeStyle(type: KnowledgeEntryType): string {
  switch (type) {
    case "Faq":
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20";
    case "Terms":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
    case "Privacy":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
    default:
      return "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20";
  }
}

export default function KnowledgeBaseSettingsPage() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [audienceFilter, setAudienceFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  // Create / Edit Dialog State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<UpsertKnowledgeEntryInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getAllKnowledgeEntries()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch((err: unknown) => {
        if (active) {
          errorToast(
            "Load Failed",
            err instanceof Error ? err.message : "Could not load knowledge base entries."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (typeFilter !== "All" && item.entryType !== typeFilter) return false;
      if (audienceFilter !== "All" && item.audience !== audienceFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.summary ?? "").toLowerCase().includes(q)
      );
    });
  }, [entries, typeFilter, audienceFilter, search]);

  const counts = useMemo(() => {
    return {
      total: entries.length,
      published: entries.filter((e) => e.isPublished).length,
      faq: entries.filter((e) => e.entryType === "Faq").length,
      terms: entries.filter((e) => e.entryType === "Terms").length,
      privacy: entries.filter((e) => e.entryType === "Privacy").length,
      staffSop: entries.filter((e) => e.audience === "Staff").length,
    };
  }, [entries]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: entries.length + 1,
    });
    setEditorOpen(true);
  };

  const openEditModal = (item: KnowledgeEntry) => {
    setEditingId(item.id);
    setForm({
      entryType: item.entryType,
      category: item.category,
      title: item.title,
      content: item.content,
      summary: item.summary ?? "",
      audience: item.audience,
      displayOrder: item.displayOrder,
      isPublished: item.isPublished,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim() || !form.category.trim()) {
      errorToast("Missing Fields", "Category, title/question, and content/answer are required.");
      return;
    }

    try {
      setSaving(true);
      const payload: UpsertKnowledgeEntryInput = {
        ...form,
        category: form.category.trim(),
        title: form.title.trim(),
        content: form.content.trim(),
        summary: form.summary?.trim() ? form.summary.trim() : null,
      };

      if (editingId !== null) {
        const updated = await updateKnowledgeEntry(editingId, payload);
        setEntries((prev) => prev.map((x) => (x.id === editingId ? updated : x)));
        successToast("Entry Updated", `"${updated.title}" is now live.`);
      } else {
        const created = await createKnowledgeEntry(payload);
        setEntries((prev) => [...prev, created]);
        successToast("Entry Created", `"${created.title}" added to knowledge base.`);
      }
      setEditorOpen(false);
    } catch (err: unknown) {
      errorToast("Save Failed", err instanceof Error ? err.message : "Could not save entry.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: KnowledgeEntry) => {
    try {
      setTogglingId(item.id);
      const updated = await toggleKnowledgeEntryPublish(item.id, !item.isPublished);
      setEntries((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      successToast(
        updated.isPublished ? "Entry Published" : "Moved to Draft",
        `"${updated.title}" visibility updated.`
      );
    } catch (err: unknown) {
      errorToast("Update Failed", err instanceof Error ? err.message : "Could not toggle status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteKnowledgeEntry(deleteTarget.id);
      setEntries((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      successToast("Entry Deleted", `"${deleteTarget.title}" removed.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      errorToast("Delete Failed", err instanceof Error ? err.message : "Could not delete entry.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Settings className="size-4" />
            System Configuration · Knowledge & Policies
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            FAQ, Policies & Terms Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Manage live public FAQs, Terms of Service, Privacy Policy sections, and internal Staff SOPs stored in PostgreSQL. Published items automatically power the public website pages and the AI Concierge Assistant.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/pms/settings"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="mr-1.5 size-3.5" />
            Property Settings
          </Link>
          <Button onClick={openCreateModal} size="sm" className="rounded-xl gap-1.5">
            <Plus className="size-4" />
            Add Entry
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Entries", value: counts.total, icon: BookOpenCheck },
          { label: "Published Live", value: counts.published, icon: Eye },
          { label: "Public FAQs", value: counts.faq, icon: HelpCircle },
          { label: "Terms Sections", value: counts.terms, icon: FileText },
          { label: "Privacy Sections", value: counts.privacy, icon: ShieldCheck },
          { label: "Staff SOPs", value: counts.staffSop, icon: Sparkles },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex items-center justify-between text-muted-foreground mb-1">
                <span className="text-[11px] font-medium">{card.label}</span>
                <Icon className="size-3.5 text-primary" />
              </div>
              <p className="text-xl font-bold text-foreground">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Faq", "Terms", "Privacy", "Policy"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                "rounded-xl px-3 py-1.5 text-xs font-semibold border transition",
                typeFilter === t
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {t === "All" ? "All Types" : t}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="w-full sm:w-44">
            <AppSelect
              value={audienceFilter}
              onValueChange={setAudienceFilter}
              options={[
                { value: "All", label: "All Audiences" },
                { value: "Public", label: "Public Only" },
                { value: "Staff", label: "Staff SOPs Only" },
              ]}
              className="h-9 rounded-xl text-xs"
            />
          </div>

          <div className="relative">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, text..."
              className="h-9 pl-8 pr-3 w-full sm:w-64 rounded-xl text-xs"
            />
          </div>
        </div>
      </div>

      {/* Entries List */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
          <Loader2 className="size-4 animate-spin text-primary" />
          Loading knowledge base...
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card py-14 text-center px-6">
          <BookOpenCheck className="size-10 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-sm font-semibold text-foreground">No matching entries found</p>
          <p className="text-xs text-muted-foreground mt-1">
            Adjust filters or create a new FAQ, policy, or SOP entry.
          </p>
          <Button onClick={openCreateModal} size="sm" className="mt-4 rounded-xl gap-1.5">
            <Plus className="size-3.5" />
            Create Entry
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((item) => (
            <div
              key={item.id}
              className={cn(
                "rounded-2xl border bg-card p-5 shadow-xs transition",
                item.isPublished ? "border-border" : "border-border/60 opacity-75"
              )}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        getTypeBadgeStyle(item.entryType)
                      )}
                    >
                      {item.entryType}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {item.category}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        item.audience === "Staff"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      )}
                    >
                      {item.audience}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      Order #{item.displayOrder}
                    </span>
                    {!item.isPublished && (
                      <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        Draft (Hidden)
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {item.title}
                  </h3>

                  {item.summary && (
                    <p className="text-xs font-medium text-primary">
                      Highlight: {item.summary}
                    </p>
                  )}

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                    {item.content}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={togglingId === item.id}
                      onClick={() => void handleTogglePublish(item)}
                      className="h-8 rounded-xl px-2.5 text-xs gap-1"
                      title={item.isPublished ? "Unpublish" : "Publish"}
                    >
                      {item.isPublished ? (
                        <>
                          <EyeOff className="size-3.5" />
                          <span className="hidden md:inline">Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="size-3.5" />
                          <span className="hidden md:inline">Publish</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(item)}
                      className="h-8 rounded-xl px-2.5 text-xs gap-1"
                    >
                      <Edit3 className="size-3.5" />
                      <span className="hidden md:inline">Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      className="h-8 rounded-xl px-2.5 text-xs text-destructive hover:text-destructive gap-1"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Updated {new Date(item.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={editorOpen} onOpenChange={(open) => !saving && setEditorOpen(open)}>
        <DialogContent className="sm:max-w-xl rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingId !== null ? "Edit Knowledge Base Entry" : "Add Knowledge Base Entry"}
            </DialogTitle>
            <DialogDescription>
              Published Public entries sync directly with `/faq`, `/terms`, `/privacy`, and the AI Concierge Assistant. Staff entries are restricted to internal PMS employees.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Entry Type</Label>
                <AppSelect
                  value={form.entryType}
                  onValueChange={(v) =>
                    setForm((prev) => ({ ...prev, entryType: v as KnowledgeEntryType }))
                  }
                  options={TYPE_OPTIONS}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Audience Scope</Label>
                <AppSelect
                  value={form.audience}
                  onValueChange={(v) =>
                    setForm((prev) => ({ ...prev, audience: v as KnowledgeAudience }))
                  }
                  options={AUDIENCE_OPTIONS}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Category</Label>
                <Input
                  required
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g. Check-In & Policies"
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Display Order</Label>
                <Input
                  type="number"
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      displayOrder: Number.parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Title / Question</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. What are the official check-in and check-out times?"
                className="h-10 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Short Highlight / Badge (Optional)</Label>
              <Input
                value={form.summary ?? ""}
                onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
                placeholder="e.g. 100% Full Refund or FDO Operational SOP"
                className="h-10 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Answer / Policy Content</Label>
              <Textarea
                required
                rows={5}
                value={form.content}
                onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                placeholder="Write clear, factual policy details or answer text..."
                className="rounded-xl text-xs leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/30 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-foreground">Published Live</p>
                <p className="text-[11px] text-muted-foreground">
                  Uncheck to save as draft without displaying publicly or in chatbot answers.
                </p>
              </div>
              <Switch
                checked={form.isPublished}
                onCheckedChange={(checked) =>
                  setForm((prev) => ({ ...prev, isPublished: checked }))
                }
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="rounded-xl text-xs gap-1.5">
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                {editingId !== null ? "Save Changes" : "Create Entry"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="Delete Knowledge Base Entry"
        description="Are you sure you want to delete this FAQ/policy entry? It will immediately disappear from the public website and chatbot answers."
        itemName={deleteTarget?.title}
        confirmText="Delete Entry"
        isLoading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
