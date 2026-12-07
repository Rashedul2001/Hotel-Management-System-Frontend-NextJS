"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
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
import { Textarea } from "@/components/ui/textarea";
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  const pathname = usePathname();
  const routeSegment = pathname?.split("/").filter(Boolean).pop() ?? "";
  const initialTab: "matrix" | "tasks" | "inspections" | "attendants" =
    routeSegment === "tasks"
      ? "tasks"
      : routeSegment === "inspections"
        ? "inspections"
        : "matrix";
  const initialMatrixFilter =
    routeSegment === "clean"
      ? "Available"
      : routeSegment === "dirty"
        ? "Cleaning"
        : routeSegment === "out-of-service"
          ? "OutOfService"
          : "All";

  const [data, setData] = useState<HousekeepingDashboardData | null>(null);
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);

  // Tabs: matrix | tasks | inspections | attendants
  const [prevRouteSegment, setPrevRouteSegment] = useState(routeSegment);
  const [activeTab, setActiveTab] = useState<"matrix" | "tasks" | "inspections" | "attendants">(initialTab);
  const [matrixStatusFilter, setMatrixStatusFilter] = useState<string>(initialMatrixFilter);

  if (routeSegment !== prevRouteSegment) {
    setPrevRouteSegment(routeSegment);
    setActiveTab(initialTab);
    setMatrixStatusFilter(initialMatrixFilter);
  }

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
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "matrix" | "tasks" | "inspections" | "attendants")}
      >
        <TabsList className="group-data-horizontal/tabs:h-auto bg-transparent p-0 flex items-center gap-2 border-b border-border pb-3 w-full justify-start rounded-none flex-wrap">
          <TabsTrigger
            value="matrix"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <Layers className="size-4" />
            Floor Operations Matrix
          </TabsTrigger>

          <TabsTrigger
            value="tasks"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <Clock className="size-4" />
            Cleaning Task Queue
          </TabsTrigger>

          <TabsTrigger
            value="inspections"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <ShieldCheck className="size-4" />
            Supervisor Inspection Queue ({data?.summary.inspectionTasks ?? 0})
          </TabsTrigger>

          <TabsTrigger
            value="attendants"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <Users className="size-4" />
            Attendant Workload
          </TabsTrigger>
        </TabsList>
      </Tabs>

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
                  {floorItem.rooms
                    .filter((room) => {
                      if (matrixStatusFilter === "All") return true;
                      if (matrixStatusFilter === "OutOfService") {
                        return room.status === "Maintenance" || room.status === "Blocked";
                      }
                      return room.status === matrixStatusFilter;
                    })
                    .map((room) => {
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
                  <div className="w-40">
                    <AppSelect
                      value={taskStatusFilter}
                      onValueChange={setTaskStatusFilter}
                      options={[
                        { value: "All", label: "All Statuses" },
                        { value: "Pending", label: "Pending" },
                        { value: "InProgress", label: "In Progress" },
                        { value: "Inspection", label: "Inspection" },
                        { value: "Clean", label: "Clean" },
                      ]}
                      className="h-10 rounded-xl px-3 text-xs font-semibold"
                    />
                  </div>

                  <div className="w-40">
                    <AppSelect
                      value={taskPriorityFilter}
                      onValueChange={setTaskPriorityFilter}
                      options={[
                        { value: "All", label: "All Priorities" },
                        { value: "Urgent", label: "Urgent" },
                        { value: "High", label: "High" },
                        { value: "Normal", label: "Normal" },
                      ]}
                      className="h-10 rounded-xl px-3 text-xs font-semibold"
                    />
                  </div>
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
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<{
    roomId: string;
    priority: string;
    attendant: string;
    dueTime: string;
  }>({
    defaultValues: {
      roomId: "",
      priority: "Normal",
      attendant: "",
      dueTime: "2:00 PM",
    },
  });

  const handleSubmit = async (values: {
    roomId: string;
    priority: string;
    attendant: string;
    dueTime: string;
  }) => {
    if (!values.roomId) {
      toast.error("Please select a room.");
      return;
    }

    const matched = staff.find((s) => s.fullName === values.attendant);

    try {
      setSubmitting(true);
      await createHousekeepingTask({
        roomId: values.roomId,
        priority: values.priority,
        assignedAttendant: values.attendant || "Housekeeping Staff",
        assignedUserId: matched?.userId || undefined,
        dueTime: values.dueTime,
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
    <Dialog open onOpenChange={(o) => !o && !submitting && onClose()}>
      <DialogContent className="sm:max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl gap-4">
        <DialogHeader className="border-b border-border pb-3 text-left">
          <DialogTitle className="text-lg font-bold text-foreground">Dispatch Cleaning Task</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Select Room *
            </label>
            <Controller
              control={form.control}
              name="roomId"
              render={({ field }) => (
                <AppSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  required
                  options={[
                    { value: "", label: "-- Choose Room --" },
                    ...rooms.map((r) => ({
                      value: r.id,
                      label: `Room #${r.roomNumber} - ${r.name} (${r.category}) [${r.status}]`,
                    })),
                  ]}
                  className="h-10 rounded-xl px-3 text-xs font-semibold"
                />
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Priority
              </label>
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={[
                      { value: "Normal", label: "Normal" },
                      { value: "High", label: "High (Checkout Turnover)" },
                      { value: "Urgent", label: "Urgent (Arrival Imminent)" },
                    ]}
                    className="h-10 rounded-xl px-3 text-xs font-semibold"
                  />
                )}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Target Due Time (BD AM/PM)
              </label>
              <Controller
                control={form.control}
                name="dueTime"
                render={({ field }) => (
                  <BdTimePicker
                    value={field.value}
                    onChange={field.onChange}
                    selectClassName="h-10 text-xs font-semibold"
                  />
                )}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Assign Attendant
            </label>
            <Controller
              control={form.control}
              name="attendant"
              render={({ field }) => (
                <AppSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: "", label: "-- Auto-assign (Housekeeping Staff) --" },
                    ...staff.map((s) => ({
                      value: s.fullName,
                      label: s.fullName,
                    })),
                  ]}
                  className="h-10 rounded-xl px-3 text-xs font-semibold"
                />
              )}
            />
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
      </DialogContent>
    </Dialog>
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
    <Dialog open onOpenChange={(o) => !o && !submitting && onClose()}>
      <DialogContent className="sm:max-w-md rounded-3xl border border-purple-500/30 bg-card p-6 shadow-2xl gap-4">
        <DialogHeader className="border-b border-border pb-3 text-left">
          <DialogTitle className="flex items-center gap-2 text-purple-600 font-bold text-sm">
            <ShieldCheck className="size-4" />
            Supervisor QA Inspection
          </DialogTitle>
        </DialogHeader>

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
          <Textarea
            rows={3}
            placeholder="Linens pristine, minibar checked, bathroom sanitized..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-2xl border border-input bg-background p-3 text-xs text-foreground shadow-none"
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
      </DialogContent>
    </Dialog>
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
    <Dialog open onOpenChange={(o) => !o && !submitting && onClose()}>
      <DialogContent className="sm:max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl gap-4">
        <DialogHeader className="text-left">
          <DialogTitle className="text-base font-bold text-foreground">
            Reassign Room #{task.roomNumber}
          </DialogTitle>
        </DialogHeader>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Select Attendant
          </label>
          <AppSelect
            value={attendant}
            onValueChange={setAttendant}
            options={[
              { value: "", label: "-- Choose Attendant --" },
              ...staff.map((s) => ({ value: s.fullName, label: s.fullName })),
            ]}
            className="h-10 rounded-xl px-3 text-xs font-semibold"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleAssign} disabled={submitting} className="font-semibold">
            {submitting ? "Saving..." : "Save Assignment"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
