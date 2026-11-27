import { apiFetch } from "@/lib/api";

export interface HousekeepingTask {
  id: string;
  roomId: string;
  roomNumber: number;
  roomCategory: string;
  floor?: number;
  currentRoomStatus?: string;
  priority: "Urgent" | "High" | "Normal";
  status: "Pending" | "InProgress" | "Inspection" | "Clean";
  assignedAttendant: string;
  dueTime: string;
  isOverdue: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface FloorRoomItem {
  id: string;
  roomNumber: number;
  name: string;
  category: string;
  floor: number;
  status: "Available" | "Occupied" | "Cleaning" | "Maintenance" | "Blocked";
  activeTask?: {
    id: string;
    priority: "Urgent" | "High" | "Normal";
    status: "Pending" | "InProgress" | "Inspection" | "Clean";
    assignedAttendant: string;
    dueTime: string;
    isOverdue: boolean;
  } | null;
}

export interface FloorMatrixItem {
  floor: number;
  totalRooms: number;
  cleanCount: number;
  dirtyCount: number;
  occupiedCount: number;
  maintenanceCount: number;
  rooms: FloorRoomItem[];
}

export interface AttendantWorkloadItem {
  id: string;
  staffCode: string;
  fullName: string;
  phone?: string;
  shift?: string;
  activeTasks: number;
  completedToday: number;
}

export interface HousekeepingDashboardData {
  summary: {
    totalRooms: number;
    cleanRooms: number;
    dirtyRooms: number;
    occupiedRooms: number;
    maintenanceRooms: number;
    pendingTasks: number;
    inProgressTasks: number;
    inspectionTasks: number;
    cleanTasksToday: number;
    urgentTasks: number;
  };
  floorMatrix: FloorMatrixItem[];
  attendantWorkload: AttendantWorkloadItem[];
  recentTasks: HousekeepingTask[];
}

export interface HousekeepingFilterParams {
  status?: string;
  priority?: string;
  floor?: number;
  roomNumber?: number;
  attendant?: string;
  page?: number;
  pageSize?: number;
}

export async function getHousekeepingDashboard(): Promise<HousekeepingDashboardData> {
  const res = await apiFetch("/api/housekeeping/dashboard");
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to load housekeeping dashboard");
  }
  return res.json();
}

export async function getHousekeepingTasks(
  params: HousekeepingFilterParams = {}
): Promise<{ totalCount: number; page: number; pageSize: number; tasks: HousekeepingTask[] }> {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.priority) sp.set("priority", params.priority);
  if (params.floor) sp.set("floor", params.floor.toString());
  if (params.roomNumber) sp.set("roomNumber", params.roomNumber.toString());
  if (params.attendant) sp.set("attendant", params.attendant);
  if (params.page) sp.set("page", params.page.toString());
  if (params.pageSize) sp.set("pageSize", params.pageSize.toString());

  const res = await apiFetch(`/api/housekeeping/tasks?${sp.toString()}`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to load housekeeping tasks");
  }
  return res.json();
}

export async function createHousekeepingTask(data: {
  roomId: string;
  priority?: string;
  assignedAttendant?: string;
  dueTime?: string;
}): Promise<HousekeepingTask> {
  const res = await apiFetch("/api/housekeeping/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create housekeeping task");
  }
  return res.json();
}

export async function updateHousekeepingStatus(
  taskId: string,
  status: "Pending" | "InProgress" | "Inspection" | "Clean"
): Promise<HousekeepingTask> {
  const res = await apiFetch(`/api/housekeeping/tasks/${taskId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update cleaning status");
  }
  return res.json();
}

export async function assignHousekeepingAttendant(
  taskId: string,
  attendantName: string
): Promise<HousekeepingTask> {
  const res = await apiFetch(`/api/housekeeping/tasks/${taskId}/assign`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attendantName }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to assign attendant");
  }
  return res.json();
}

export async function inspectHousekeepingTask(
  taskId: string,
  passed: boolean,
  notes?: string
): Promise<{ task: HousekeepingTask; message: string }> {
  const res = await apiFetch(`/api/housekeeping/tasks/${taskId}/inspect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passed, notes }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to submit inspection");
  }
  return res.json();
}

export async function getHousekeepingStaff(): Promise<
  Array<{ id: string; staffCode: string; fullName: string; phone?: string; shift?: string }>
> {
  const res = await apiFetch("/api/housekeeping/staff");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to load housekeeping attendants");
  }
  return res.json();
}

export async function submitGuestRoomRequest(data: {
  type: "Housekeeping" | "Amenity" | "Maintenance";
  title: string;
  details?: string;
  urgency?: "Normal" | "Urgent";
}): Promise<{ message: string; roomNumber: number; title: string }> {
  const res = await apiFetch("/api/housekeeping/guest-request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to submit room service request");
  }
  return res.json();
}
