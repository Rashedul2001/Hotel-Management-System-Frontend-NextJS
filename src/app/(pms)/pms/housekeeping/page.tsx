"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Sparkles,
  BedDouble,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  Search,
  Plus,
  User,
  Users,
  Check,
  X,
  Loader2,
  Filter,
  Eye,
  Wrench,
  Ban,
  Layers,
  CalendarCheck,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BdTimePicker } from "@/components/ui/bd-time-picker";
import { normalizeToBdAmPm } from "@/lib/date-utils";
import { toast } from "sonner";
import {
  getHousekeepingDashboard,
  getHousekeepingTasks,
  createHousekeepingTask,
  updateHousekeepingStatus,
  assignHousekeepingAttendant,
  inspectHousekeepingTask,
  getHousekeepingStaff,
  type HousekeepingDashboardData,
  type HousekeepingTask,
  type FloorMatrixItem,
  type FloorRoomItem,
} from "@/lib/housekeeping-api";
import { getRooms } from "@/lib/admin-rooms-api";
import type { Room } from "@/types/room";

function getStatusBadge(status: string) {
  switch (status) {
    case "Available":
    case "Clean":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
    case "Occupied":
      return "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400";
    case "Cleaning":
    case "InProgress":
      return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
    case "Inspection":
      return "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400";
    case "Maintenance":
      return "border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400";
    case "Blocked":
      return "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400";
    case "Pending":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

function getPriorityBadge(priority: string) {
  switch (priority) {
    case "Urgent":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 font-bold";
    case "High":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 font-semibold";
    default:
      return "bg-muted text-muted-foreground border border-border";
  }
}

export default function PMSHousekeepingPage() {
  const [data, setData] = useState<HousekeepingDashboardData | null>(null);
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);

  // Tabs: matrix | tasks | inspections | attendants
  const [activeTab, setActiveTab] = useState<"matrix" | "tasks" | "inspections" | "attendants">("matrix");

  // Filters for tasks tab
  const [taskStatusFilter, setTaskStatusFilter] = useState("All");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inspectModalTarget, setInspectModalTarget] = useState<HousekeepingTask | null>(null);
  const [assignModalTarget, setAssignModalTarget] = useState<HousekeepingTask | null>(null);

  // Room list for task creation
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [staffList, setStaffList] = useState<Array<{ id: string; userId?: string | null; fullName: string; staffCode: string }>>([]);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const dashData = await getHousekeepingDashboard();
      setData(dashData);
      setTasks(dashData.recentTasks || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load housekeeping operations data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTasksData = useCallback(async () => {
    try {
      setTasksLoading(true);
      const res = await getHousekeepingTasks({
        status: taskStatusFilter,
        priority: taskPriorityFilter,
        pageSize: 100,
      });
      setTasks(res.tasks);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load task queue.");
    } finally {
      setTasksLoading(false);
    }
  }, [taskStatusFilter, taskPriorityFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadDashboardData(), 0);
    return () => window.clearTimeout(t);
  }, [loadDashboardData]);

  useEffect(() => {
    if (activeTab !== "tasks" && activeTab !== "inspections") return;
    const t = window.setTimeout(() => void loadTasksData(), 0);
    return () => window.clearTimeout(t);
  }, [activeTab, loadTasksData]);

  const loadSupportingData = async () => {
    try {
      const [roomsRes, staffRes] = await Promise.all([
        getRooms({ pageSize: 150 }),
        getHousekeepingStaff(),
      ]);
      setAllRooms(roomsRes.rooms || []);
      setStaffList(staffRes || []);
    } catch {
      // Ignored
    }
  };

  const handleOpenCreateModal = () => {
    loadSupportingData();
    setCreateModalOpen(true);
  };

  const handleOpenAssignModal = (task: HousekeepingTask) => {
    loadSupportingData();
    setAssignModalTarget(task);
  };

  const handleAdvanceStatus = async (task: HousekeepingTask) => {
    const nextStatusMap: Record<string, "Pending" | "InProgress" | "Inspection" | "Clean"> = {
      Pending: "InProgress",
      InProgress: "Inspection",
      Inspection: "Clean",
    };
    const nextStatus = nextStatusMap[task.status] || "Clean";

    try {
      await updateHousekeepingStatus(task.id, nextStatus);
      toast.success(`Room #${task.roomNumber} advanced to ${nextStatus}.`);
      loadDashboardData();
      if (activeTab === "tasks" || activeTab === "inspections") {
        loadTasksData();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch =
        !searchQuery ||
        String(t.roomNumber).includes(searchQuery.trim()) ||
        t.assignedAttendant.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        t.roomCategory.toLowerCase().includes(searchQuery.trim().toLowerCase());

      if (activeTab === "inspections") {
        return matchesSearch && t.status === "Inspection";
      }

      return matchesSearch;
    });
  }, [tasks, searchQuery, activeTab]);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="size-4" />
            Hotel Operations & Housekeeping
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Housekeeping Management Board
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time floor matrix, automated checkout turnover cleaning, supervisor inspections, and staff workload dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadDashboardData();
              if (activeTab === "tasks") loadTasksData();
            }}
            className="rounded-xl gap-2"
          >
            <RotateCcw className="size-4" />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={handleOpenCreateModal}
            className="rounded-xl gap-2 bg-primary text-primary-foreground font-semibold shadow-sm"
          >
            <Plus className="size-4" />
            Dispatch Cleaning Task
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Inventory
          </span>
          <div className="text-2xl font-black text-foreground">
            {data?.summary.totalRooms ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">All hotel keys</p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Clean / Available
          </span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {data?.summary.cleanRooms ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Ready for check-in</p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
            Dirty / In Cleaning
          </span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {data?.summary.dirtyRooms ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Turnovers & stayover</p>
        </div>

        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            Occupied
          </span>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {data?.summary.occupiedRooms ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">In-house guests</p>
        </div>

        <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
            Inspection Queue
          </span>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
            {data?.summary.inspectionTasks ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Awaiting approval</p>
        </div>

        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
            Urgent Tasks
          </span>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
            {data?.summary.urgentTasks ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">High priority queue</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("matrix")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "matrix"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="size-4" />
          Floor Operations Matrix
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "tasks"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <Clock className="size-4" />
          Cleaning Task Queue
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("inspections")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "inspections"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <ShieldCheck className="size-4" />
          Supervisor Inspection Queue ({data?.summary.inspectionTasks ?? 0})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("attendants")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "attendants"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <Users className="size-4" />
          Attendant Workload
        </button>
      </div>

      {/* TAB 1: FLOOR OPERATIONS MATRIX */}
      {activeTab === "matrix" && (
        <div className="space-y-6">
          {loading ? (
            <div className="py-20 text-center flex flex-col items-center justify-center">
              <Loader2 className="size-8 animate-spin text-primary mb-3" />
              <p className="text-xs text-muted-foreground">Loading room status matrix...</p>
            </div>
          ) : !data?.floorMatrix || data.floorMatrix.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-border p-6 text-xs text-muted-foreground">
              No floors or rooms registered in the system.
            </div>
          ) : (
            data.floorMatrix.map((floorItem) => (
              <div
                key={floorItem.floor}
                className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary font-black text-sm">
                      {floorItem.floor}F
                    </span>
                    <div>
                      <h3 className="font-bold text-base text-foreground">
                        Floor {floorItem.floor} Operations
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {floorItem.totalRooms} rooms total • {floorItem.cleanCount} Clean •{" "}
                        {floorItem.dirtyCount} Dirty • {floorItem.occupiedCount} Occupied
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600">
                      ● Clean: {floorItem.cleanCount}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600">
                      ● Dirty: {floorItem.dirtyCount}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600">
                      ● Occupied: {floorItem.occupiedCount}
                    </span>
                  </div>
                </div>

                {/* Rooms Grid for this floor */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {floorItem.rooms.map((room) => {
                    const task = room.activeTask;

                    return (
                      <div
                        key={room.id}
                        className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2 transition shadow-2xs hover:shadow-sm ${
                          room.status === "Available"
                            ? "border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50"
                            : room.status === "Cleaning"
                            ? "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50"
                            : room.status === "Occupied"
                            ? "border-blue-500/30 bg-blue-500/5 hover:border-blue-500/50"
                            : "border-border bg-muted/40"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-lg font-black text-foreground">
                              #{room.roomNumber}
                            </span>
                            <span className="block text-[10px] text-muted-foreground truncate max-w-[90px]">
                              {room.category}
                            </span>
                          </div>

                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getStatusBadge(
                              room.status
                            )}`}
                          >
                            {room.status}
                          </span>
                        </div>

                        {/* Active Task or Attendant info */}
                        <div className="text-[11px] space-y-1 pt-1 border-t border-border/40">
                          {task ? (
                            <>
                              <div className="flex items-center justify-between text-[10px]">
                                <span className={getPriorityBadge(task.priority) + " px-1.5 py-0.2 rounded"}>
                                  {task.priority}
                                </span>
                                <span className="font-semibold text-muted-foreground">
                                  {task.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground truncate font-medium">
                                👤 {task.assignedAttendant || "Unassigned"}
                              </p>
                              {task.status === "Inspection" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectModalTarget({
                                      id: task.id,
                                      roomId: room.id,
                                      roomNumber: room.roomNumber,
                                      roomCategory: room.category,
                                      priority: task.priority,
                                      status: task.status,
                                      assignedAttendant: task.assignedAttendant,
                                      dueTime: task.dueTime,
                                      isOverdue: task.isOverdue,
                                      createdAt: new Date().toISOString(),
                                    })
                                  }
                                  className="w-full mt-1 px-2 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] transition text-center"
                                >
                                  Inspect Room
                                </button>
                              ) : task.status !== "Clean" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAdvanceStatus({
                                      id: task.id,
                                      roomId: room.id,
                                      roomNumber: room.roomNumber,
                                      roomCategory: room.category,
                                      priority: task.priority,
                                      status: task.status,
                                      assignedAttendant: task.assignedAttendant,
                                      dueTime: task.dueTime,
                                      isOverdue: task.isOverdue,
                                      createdAt: new Date().toISOString(),
                                    })
                                  }
                                  className="w-full mt-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] transition text-center"
                                >
                                  Advance &rarr;
                                </button>
                              ) : null}
                            </>
                          ) : (
                            <div className="py-1">
                              <p className="text-[10px] text-muted-foreground italic">No active task</p>
                              {room.status === "Cleaning" && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await createHousekeepingTask({
                                        roomId: room.id,
                                        priority: "Normal",
                                        assignedAttendant: "Housekeeping Staff",
                                      });
                                      toast.success(`Task created for Room #${room.roomNumber}`);
                                      loadDashboardData();
                                    } catch (err: unknown) {
                                      toast.error(err instanceof Error ? err.message : "Error creating task");
                                    }
                                  }}
                                  className="w-full mt-1 px-2 py-0.5 rounded-md border border-primary/40 bg-primary/10 text-primary font-bold text-[10px]"
                                >
                                  + Create Task
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2 & 3: CLEANING TASK QUEUE / INSPECTION QUEUE */}
      {(activeTab === "tasks" || activeTab === "inspections") && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search room # or attendant..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 rounded-xl"
                />
              </div>

              {activeTab === "tasks" && (
                <>
                  <select
                    value={taskStatusFilter}
                    onChange={(e) => setTaskStatusFilter(e.target.value)}
                    className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground outline-none"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="InProgress">In Progress</option>
                    <option value="Inspection">Inspection</option>
                    <option value="Clean">Clean</option>
                  </select>

                  <select
                    value={taskPriorityFilter}
                    onChange={(e) => setTaskPriorityFilter(e.target.value)}
                    className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground outline-none"
                  >
                    <option value="All">All Priorities</option>
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Normal">Normal</option>
                  </select>
                </>
              )}
            </div>

            <Button
              size="sm"
              onClick={handleOpenCreateModal}
              className="rounded-xl gap-1.5 bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4" />
              New Cleaning Task
            </Button>
          </div>

          {/* Tasks Table */}
          <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-4">Room</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Cleaning Status</th>
                    <th className="py-3.5 px-4">Assigned Attendant</th>
                    <th className="py-3.5 px-4">Due Time</th>
                    <th className="py-3.5 px-4">Room Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {tasksLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        <Loader2 className="size-6 animate-spin mx-auto text-primary mb-2" />
                        Loading cleaning tasks...
                      </td>
                    </tr>
                  ) : filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        No cleaning tasks match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((t) => (
                      <tr key={t.id} className="hover:bg-muted/30 transition">
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-sm text-foreground">
                            #{t.roomNumber}
                          </span>
                          <span className="block text-[11px] text-muted-foreground">
                            {t.roomCategory} • {t.floor ? `${t.floor}F` : "Main"}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] ${getPriorityBadge(t.priority)}`}>
                            {t.priority}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border uppercase tracking-wider ${getStatusBadge(t.status)}`}>
                            {t.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground">
                              {t.assignedAttendant || "Unassigned"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenAssignModal(t)}
                              className="text-[10px] text-primary hover:underline ml-1 cursor-pointer"
                            >
                              Reassign
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-muted-foreground">
                          {normalizeToBdAmPm(t.dueTime, "2:00 PM")}
                          {t.isOverdue && (
                            <span className="ml-1 text-[10px] text-rose-600 font-bold">
                              (Overdue)
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${getStatusBadge(t.currentRoomStatus || "Cleaning")}`}>
                            {t.currentRoomStatus || "Cleaning"}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {t.status === "Inspection" ? (
                              <Button
                                size="sm"
                                onClick={() => setInspectModalTarget(t)}
                                className="h-8 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
                              >
                                <ShieldCheck className="size-3.5 mr-1" />
                                Inspect
                              </Button>
                            ) : t.status !== "Clean" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAdvanceStatus(t)}
                                className="h-8 rounded-lg text-xs font-semibold"
                              >
                                Advance ({t.status === "Pending" ? "Start" : "Done"})
                              </Button>
                            ) : (
                              <span className="text-emerald-600 font-bold text-xs flex items-center gap-1">
                                <Check className="size-3.5" />
                                Ready
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ATTENDANTS & STAFF WORKLOAD */}
      {activeTab === "attendants" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data?.attendantWorkload.map((attendant) => (
              <div
                key={attendant.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-sm">
                      {attendant.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-foreground">
                        {attendant.fullName}
                      </h4>
                      <p className="text-xs text-muted-foreground font-mono">
                        {attendant.staffCode} • {attendant.shift || "Morning Shift"}
                      </p>
                    </div>
                  </div>

                  <span className="size-2.5 rounded-full bg-emerald-500" />
                </div>

                <div className="grid grid-cols-2 gap-2 text-center pt-2 border-t border-border">
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-2.5">
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                      Active Tasks
                    </span>
                    <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                      {attendant.activeTasks}
                    </span>
                  </div>

                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-2.5">
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                      Cleaned Today
                    </span>
                    <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                      {attendant.completedToday}
                    </span>
                  </div>
                </div>

                {attendant.phone && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-1">
                    <Phone className="size-3.5" />
                    {attendant.phone}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE CLEANING TASK MODAL */}
      {createModalOpen && (
        <CreateTaskModal
          rooms={allRooms}
          staff={staffList}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={() => {
            setCreateModalOpen(false);
            loadDashboardData();
            if (activeTab === "tasks") loadTasksData();
          }}
        />
      )}

      {/* SUPERVISOR INSPECTION MODAL */}
      {inspectModalTarget && (
        <InspectModal
          task={inspectModalTarget}
          onClose={() => setInspectModalTarget(null)}
          onSuccess={() => {
            setInspectModalTarget(null);
            loadDashboardData();
            if (activeTab === "tasks" || activeTab === "inspections") loadTasksData();
          }}
        />
      )}

      {/* ASSIGN ATTENDANT MODAL */}
      {assignModalTarget && (
        <AssignModal
          task={assignModalTarget}
          staff={staffList}
          onClose={() => setAssignModalTarget(null)}
          onSuccess={() => {
            setAssignModalTarget(null);
            loadDashboardData();
            if (activeTab === "tasks") loadTasksData();
          }}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// SUB-MODALS
// -------------------------------------------------------------

function CreateTaskModal({
  rooms,
  staff,
  onClose,
  onSuccess,
}: {
  rooms: Room[];
  staff: Array<{ id: string; userId?: string | null; fullName: string }>;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [roomId, setRoomId] = useState("");
  const [priority, setPriority] = useState("Normal");
  const [attendant, setAttendant] = useState("");
  const [dueTime, setDueTime] = useState("2:00 PM");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId) {
      toast.error("Please select a room.");
      return;
    }

    const matched = staff.find((s) => s.fullName === attendant);

    try {
      setSubmitting(true);
      await createHousekeepingTask({
        roomId,
        priority,
        assignedAttendant: attendant || "Housekeeping Staff",
        assignedUserId: matched?.userId || undefined,
        dueTime,
      });
      window.dispatchEvent(new Event("velora:notifications-updated"));
      toast.success("Cleaning task successfully dispatched!");
      onSuccess();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to dispatch cleaning task.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-lg font-bold text-foreground">Dispatch Cleaning Task</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Select Room *
            </label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
            >
              <option value="">-- Choose Room --</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room #{r.roomNumber} - {r.name} ({r.category}) [{r.status}]
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="Normal">Normal</option>
                <option value="High">High (Checkout Turnover)</option>
                <option value="Urgent">Urgent (Arrival Imminent)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Target Due Time (BD AM/PM)
              </label>
              <BdTimePicker
                value={dueTime}
                onChange={setDueTime}
                selectClassName="h-10 text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Assign Attendant
            </label>
            <select
              value={attendant}
              onChange={(e) => setAttendant(e.target.value)}
              className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
            >
              <option value="">-- Auto-assign (Housekeeping Staff) --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.fullName}>
                  {s.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="font-semibold">
              {submitting ? "Dispatching..." : "Dispatch Task"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InspectModal({
  task,
  onClose,
  onSuccess,
}: {
  task: HousekeepingTask;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleDecision = async (passed: boolean) => {
    try {
      setSubmitting(true);
      const res = await inspectHousekeepingTask(task.id, passed, notes);
      toast.success(res.message);
      onSuccess();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Inspection submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-purple-500/30 bg-card p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2 text-purple-600 font-bold text-sm">
            <ShieldCheck className="size-4" />
            Supervisor QA Inspection
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
            ✕
          </button>
        </div>

        <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Target Room:</span>
            <span className="font-bold text-foreground">Room #{task.roomNumber} ({task.roomCategory})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Attendant:</span>
            <span className="font-semibold text-foreground">{task.assignedAttendant}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Completed At:</span>
            <span className="font-mono text-muted-foreground">Just now</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Inspection Notes / Checklist Feedback
          </label>
          <textarea
            rows={3}
            placeholder="Linens pristine, minibar checked, bathroom sanitized..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-2xl border border-input bg-background p-3 text-xs text-foreground focus:outline-none"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={() => handleDecision(false)}
            className="flex-1 font-semibold"
          >
            Fail (Request Rework)
          </Button>
          <Button
            type="button"
            disabled={submitting}
            onClick={() => handleDecision(true)}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          >
            Pass & Make Available
          </Button>
        </div>
      </div>
    </div>
  );
}

function AssignModal({
  task,
  staff,
  onClose,
  onSuccess,
}: {
  task: HousekeepingTask;
  staff: Array<{ id: string; userId?: string | null; fullName: string }>;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [attendant, setAttendant] = useState(task.assignedAttendant || "");
  const [submitting, setSubmitting] = useState(false);

  const handleAssign = async () => {
    if (!attendant) {
      toast.error("Please select an attendant.");
      return;
    }
    const matched = staff.find((s) => s.fullName === attendant);
    try {
      setSubmitting(true);
      await assignHousekeepingAttendant(task.id, attendant, matched?.userId || undefined);
      toast.success(`Task reassigned to ${attendant}`);
      window.dispatchEvent(new Event("velora:notifications-updated"));
      onSuccess();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reassign attendant.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-foreground">
          Reassign Room #{task.roomNumber}
        </h3>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Select Attendant
          </label>
          <select
            value={attendant}
            onChange={(e) => setAttendant(e.target.value)}
            className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
          >
            <option value="">-- Choose Attendant --</option>
            {staff.map((s) => (
              <option key={s.id} value={s.fullName}>
                {s.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleAssign} disabled={submitting} className="font-semibold">
            {submitting ? "Saving..." : "Save Assignment"}
          </Button>
        </div>
      </div>
    </div>
  );
}
