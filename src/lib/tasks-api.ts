import { apiFetch } from "@/lib/api";

export interface StaffTaskItem {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  priority: "Low" | "Normal" | "High" | "Urgent" | string;
  status: "Pending" | "InProgress" | "Done" | "Cancelled" | string;
  departmentId?: string | null;
  departmentName?: string | null;
  assignedToUserId: string;
  assignedToName?: string;
  assignedToEmail?: string | null;
  assignedByUserId: string;
  assignedByName?: string;
  linkedEntityType?: string | null;
  linkedEntityId?: string | null;
  dueAt?: string | null;
  completedAt?: string | null;
  completionNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssignableStaffUser {
  userId: string;
  staffId?: string | null;
  staffCode?: string | null;
  fullName: string;
  email: string;
  departmentId?: string | null;
  departmentName?: string | null;
  shift?: string | null;
}

function extractArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && "items" in data && Array.isArray((data as { items: unknown }).items)) {
    return (data as { items: T[] }).items;
  }
  return [];
}

export async function getAssignedTasks(status?: string): Promise<StaffTaskItem[]> {
  const qs = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  const res = await apiFetch(`/api/tasks/assigned${qs}`, { cache: "no-store" });
  if (!res.ok) return [];
  return extractArray<StaffTaskItem>(await res.json());
}

export async function getManagedTasks(status?: string, category?: string): Promise<StaffTaskItem[]> {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  if (category && category !== "all") params.set("category", category);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiFetch(`/api/tasks/manage${qs}`, { cache: "no-store" });
  if (!res.ok) return [];
  return extractArray<StaffTaskItem>(await res.json());
}

export async function getAssignableStaff(): Promise<AssignableStaffUser[]> {
  const res = await apiFetch("/api/tasks/assignable-staff", { cache: "no-store" });
  if (!res.ok) return [];
  return extractArray<AssignableStaffUser>(await res.json());
}

export async function createStaffTask(input: {
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  assignedToUserId: string;
  dueAt?: string;
}): Promise<StaffTaskItem> {
  const res = await apiFetch("/api/tasks", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to assign task");
  }
  return res.json();
}

export async function updateStaffTaskStatus(
  id: string,
  status: string,
  completionNotes?: string
): Promise<StaffTaskItem> {
  const res = await apiFetch(`/api/tasks/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, completionNotes }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update task status");
  }
  return res.json();
}

export async function deleteStaffTask(id: string): Promise<void> {
  const res = await apiFetch(`/api/tasks/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to delete task");
  }
}
