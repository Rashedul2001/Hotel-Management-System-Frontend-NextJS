import { apiFetch } from "@/lib/api";

export interface MaintenanceWorkOrder {
  id: string;
  title: string;
  location: string;
  roomId?: string;
  roomNumber?: number;
  roomStatus?: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  status: "Open" | "InProgress" | "PendingParts" | "Resolved";
  assignedTechnician: string;
  assignedUserId?: string | null;
  estimatedCost?: number | null;
  staffTaskId?: string | null;
  description?: string;
  reportedAt: string;
  resolvedAt?: string;
}

export interface MaintenanceDashboardData {
  summary: {
    totalOrders: number;
    openOrders: number;
    inProgressOrders: number;
    pendingPartsOrders: number;
    resolvedOrders: number;
    criticalOrders: number;
    highOrders: number;
    mediumOrders: number;
    lowOrders: number;
  };
  technicianWorkload: Array<{
    id: string;
    staffCode: string;
    fullName: string;
    phone?: string;
    shift?: string;
    activeOrders: number;
    resolvedOrders: number;
  }>;
  recentOrders: MaintenanceWorkOrder[];
}

export interface MaintenanceFilterParams {
  severity?: string;
  status?: string;
  location?: string;
  roomId?: string;
  technician?: string;
  page?: number;
  pageSize?: number;
}

export async function getMaintenanceDashboard(): Promise<MaintenanceDashboardData> {
  const res = await apiFetch("/api/maintenance/dashboard");
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to load maintenance dashboard");
  }
  return res.json();
}

export async function getMaintenanceWorkOrders(
  params: MaintenanceFilterParams = {}
): Promise<{ totalCount: number; page: number; pageSize: number; orders: MaintenanceWorkOrder[] }> {
  const sp = new URLSearchParams();
  if (params.severity) sp.set("severity", params.severity);
  if (params.status) sp.set("status", params.status);
  if (params.location) sp.set("location", params.location);
  if (params.roomId) sp.set("roomId", params.roomId);
  if (params.technician) sp.set("technician", params.technician);
  if (params.page) sp.set("page", params.page.toString());
  if (params.pageSize) sp.set("pageSize", params.pageSize.toString());

  const res = await apiFetch(`/api/maintenance/work-orders?${sp.toString()}`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to load maintenance work orders");
  }
  return res.json();
}

export async function createMaintenanceWorkOrder(data: {
  title: string;
  location: string;
  roomId?: string;
  severity?: string;
  assignedTechnician?: string;
  assignedUserId?: string;
  estimatedCost?: number;
  description?: string;
}): Promise<MaintenanceWorkOrder> {
  const res = await apiFetch("/api/maintenance/work-orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create work order");
  }
  return res.json();
}

export async function updateMaintenanceStatus(
  orderId: string,
  status: "Open" | "InProgress" | "PendingParts" | "Resolved"
): Promise<MaintenanceWorkOrder> {
  const res = await apiFetch(`/api/maintenance/work-orders/${orderId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update work order status");
  }
  return res.json();
}

export async function assignMaintenanceTechnician(
  orderId: string,
  technicianName: string,
  userId?: string
): Promise<MaintenanceWorkOrder> {
  const res = await apiFetch(`/api/maintenance/work-orders/${orderId}/assign`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ technicianName, userId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to assign technician");
  }
  return res.json();
}

export async function resolveMaintenanceWorkOrder(
  orderId: string,
  data: { resolutionNotes?: string; nextRoomStatus?: string }
): Promise<{ order: MaintenanceWorkOrder; message: string }> {
  const res = await apiFetch(`/api/maintenance/work-orders/${orderId}/resolve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to resolve work order");
  }
  return res.json();
}

export async function getMaintenanceStaff(): Promise<
  Array<{ id: string; staffCode: string; userId?: string | null; fullName: string; phone?: string; shift?: string }>
> {
  const res = await apiFetch("/api/maintenance/staff");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to load maintenance technicians");
  }
  return res.json();
}

export async function deleteMaintenanceWorkOrder(orderId: string): Promise<void> {
  const res = await apiFetch(`/api/maintenance/work-orders/${orderId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to delete work order");
  }
}
