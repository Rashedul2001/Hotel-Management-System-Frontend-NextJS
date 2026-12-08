import { apiFetch } from "@/lib/api";
import { getErrorMessage } from "@/lib/admin-rooms-api";

export type KnowledgeEntryType = "Faq" | "Terms" | "Privacy" | "Policy";
export type KnowledgeAudience = "Public" | "Staff";

export interface KnowledgeEntry {
  id: number;
  entryType: KnowledgeEntryType;
  category: string;
  title: string;
  content: string;
  summary?: string | null;
  audience: KnowledgeAudience;
  displayOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface UpsertKnowledgeEntryInput {
  entryType: KnowledgeEntryType;
  category: string;
  title: string;
  content: string;
  summary?: string | null;
  audience: KnowledgeAudience;
  displayOrder: number;
  isPublished: boolean;
}

export async function getPublicKnowledgeEntries(
  entryType?: KnowledgeEntryType
): Promise<KnowledgeEntry[]> {
  const query = entryType ? `?entryType=${encodeURIComponent(entryType)}` : "";
  const res = await apiFetch(`/api/knowledge/public${query}`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to load hotel information."));
  }
  return (await res.json()) as KnowledgeEntry[];
}

export async function getAllKnowledgeEntries(
  entryType?: string,
  audience?: string
): Promise<KnowledgeEntry[]> {
  const params = new URLSearchParams();
  if (entryType && entryType !== "All") params.set("entryType", entryType);
  if (audience && audience !== "All") params.set("audience", audience);
  const qs = params.toString() ? `?${params.toString()}` : "";

  const res = await apiFetch(`/api/knowledge${qs}`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to load knowledge base entries."));
  }
  return (await res.json()) as KnowledgeEntry[];
}

export async function createKnowledgeEntry(
  payload: UpsertKnowledgeEntryInput
): Promise<KnowledgeEntry> {
  const res = await apiFetch("/api/knowledge", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to create entry."));
  }
  return (await res.json()) as KnowledgeEntry;
}

export async function updateKnowledgeEntry(
  id: number,
  payload: UpsertKnowledgeEntryInput
): Promise<KnowledgeEntry> {
  const res = await apiFetch(`/api/knowledge/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to update entry."));
  }
  return (await res.json()) as KnowledgeEntry;
}

export async function toggleKnowledgeEntryPublish(
  id: number,
  isPublished: boolean
): Promise<KnowledgeEntry> {
  const res = await apiFetch(`/api/knowledge/${id}/publish`, {
    method: "PATCH",
    body: JSON.stringify({ isPublished }),
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to update publish status."));
  }
  return (await res.json()) as KnowledgeEntry;
}

export async function deleteKnowledgeEntry(id: number): Promise<void> {
  const res = await apiFetch(`/api/knowledge/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await getErrorMessage(res, "Failed to delete entry."));
  }
}
