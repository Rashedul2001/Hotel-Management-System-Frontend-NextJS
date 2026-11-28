"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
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
  Trash2,
  Building,
  ShieldAlert,
  ArrowRight,
  Phone,
  BedDouble,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  getMaintenanceDashboard,
  getMaintenanceWorkOrders,
  createMaintenanceWorkOrder,
  updateMaintenanceStatus,
  assignMaintenanceTechnician,
  resolveMaintenanceWorkOrder,
  getMaintenanceStaff,
  deleteMaintenanceWorkOrder,
  type MaintenanceDashboardData,
  type MaintenanceWorkOrder,
} from "@/lib/maintenance-api";
import { getRooms } from "@/lib/admin-rooms-api";
import type { Room } from "@/types/room";

function getSeverityBadge(severity: string) {
  switch (severity) {
    case "Critical":
      return "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-400 font-black animate-pulse";
    case "High":
      return "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold";
    case "Medium":
      return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400 font-semibold";
    case "Low":
      return "border-border bg-muted text-muted-foreground";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case "Open":
      return "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400";
    case "InProgress":
      return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
    case "PendingParts":
      return "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400";
    case "Resolved":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

export default function PMSMaintenancePage() {
  const [data, setData] = useState<MaintenanceDashboardData | null>(null);
  const [orders, setOrders] = useState<MaintenanceWorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Tabs: orders | technicians
  const [activeTab, setActiveTab] = useState<"orders" | "technicians">("orders");

  // Filters
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [resolveModalTarget, setResolveModalTarget] = useState<MaintenanceWorkOrder | null>(null);
  const [assignModalTarget, setAssignModalTarget] = useState<MaintenanceWorkOrder | null>(null);

  // Supporting lists
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [staffList, setStaffList] = useState<Array<{ id: string; userId?: string | null; fullName: string; staffCode: string }>>([]);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const dashData = await getMaintenanceDashboard();
      setData(dashData);
      setOrders(dashData.recentOrders || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load maintenance operations data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrdersData = useCallback(async () => {
    try {
      setOrdersLoading(true);
      const res = await getMaintenanceWorkOrders({
        severity: severityFilter,
        status: statusFilter,
        pageSize: 100,
      });
      setOrders(res.orders);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load work orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, [severityFilter, statusFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadDashboardData(), 0);
    return () => window.clearTimeout(t);
  }, [loadDashboardData]);

  useEffect(() => {
    if (activeTab !== "orders") return;
    const t = window.setTimeout(() => void loadOrdersData(), 0);
    return () => window.clearTimeout(t);
  }, [activeTab, loadOrdersData]);

  const loadSupportingData = async () => {
    try {
      const [roomsRes, staffRes] = await Promise.all([
        getRooms({ pageSize: 150 }),
        getMaintenanceStaff(),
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

  const handleOpenAssignModal = (order: MaintenanceWorkOrder) => {
    loadSupportingData();
    setAssignModalTarget(order);
  };

  const handleAdvanceStatus = async (order: MaintenanceWorkOrder) => {
    if (order.status === "Open") {
      try {
        await updateMaintenanceStatus(order.id, "InProgress");
        toast.success(`Work order '${order.title}' marked In Progress.`);
        loadDashboardData();
        loadOrdersData();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Status update failed.");
      }
    } else if (order.status === "InProgress") {
      setResolveModalTarget(order);
    }
  };

  const handleDelete = async (orderId: string) => {
    if (!confirm("Are you sure you want to delete this maintenance record?")) return;
    try {
      await deleteMaintenanceWorkOrder(orderId);
      toast.success("Work order deleted.");
      loadDashboardData();
      loadOrdersData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete work order.");
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        !searchQuery ||
        o.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        o.location.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        o.assignedTechnician.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesSearch;
    });
  }, [orders, searchQuery]);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Wrench className="size-4" />
            Engineering & Facilities
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Maintenance Work Orders
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Defect reporting, automatic room maintenance locking, technician work order dispatch, and equipment resolution.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadDashboardData();
              loadOrdersData();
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
            Log Work Order
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Orders
          </span>
          <div className="text-2xl font-black text-foreground">
            {data?.summary.totalOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">All logged records</p>
        </div>

        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
            Critical Issues
          </span>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
            {data?.summary.criticalOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Rooms blocked / lock</p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
            Open / Pending
          </span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {data?.summary.openOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Awaiting technician</p>
        </div>

        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            In Progress
          </span>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {data?.summary.inProgressOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Under active repair</p>
        </div>

        <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
            Pending Parts
          </span>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
            {data?.summary.pendingPartsOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Parts / vendor delay</p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Resolved
          </span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {data?.summary.resolvedOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Repaired & verified</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "orders"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="size-4" />
          Work Orders Queue
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("technicians")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "technicians"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <Users className="size-4" />
          Technicians & Engineering Staff
        </button>
      </div>

      {/* TAB 1: WORK ORDERS QUEUE */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search issue or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 rounded-xl"
                />
              </div>

              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground outline-none"
              >
                <option value="All">All Severities</option>
                <option value="Critical">Critical (Room Blocked)</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Open">Open</option>
                <option value="InProgress">In Progress</option>
                <option value="PendingParts">Pending Parts</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <Button
              size="sm"
              onClick={handleOpenCreateModal}
              className="rounded-xl gap-1.5 bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4" />
              New Work Order
            </Button>
          </div>

          {/* Table */}
          <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-4">Title & Issue</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Severity</th>
                    <th className="py-3.5 px-4">Order Status</th>
                    <th className="py-3.5 px-4">Assigned Technician</th>
                    <th className="py-3.5 px-4">Reported</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ordersLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        <Loader2 className="size-6 animate-spin mx-auto text-primary mb-2" />
                        Loading work orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        No maintenance work orders match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-muted/30 transition">
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-sm text-foreground block">
                            {o.title}
                          </span>
                          {o.description && (
                            <span className="text-[11px] text-muted-foreground line-clamp-1 max-w-xs">
                              {o.description}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            <Building className="size-3.5 text-muted-foreground" />
                            {o.location}
                          </span>
                          {o.roomNumber && (
                            <span className="text-[10px] text-muted-foreground block">
                              Room #{o.roomNumber} ({o.roomStatus || "Active"})
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-1 rounded-md text-[10px] border ${getSeverityBadge(o.severity)}`}>
                            {o.severity}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border uppercase tracking-wider ${getStatusBadge(o.status)}`}>
                            {o.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground">
                              {o.assignedTechnician || "Unassigned"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenAssignModal(o)}
                              className="text-[10px] text-primary hover:underline ml-1 cursor-pointer"
                            >
                              Reassign
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-muted-foreground">
                          {new Date(o.reportedAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {o.status === "Open" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAdvanceStatus(o)}
                                className="h-8 rounded-lg text-xs font-semibold"
                              >
                                Start Repair
                              </Button>
                            )}

                            {o.status === "InProgress" && (
                              <Button
                                size="sm"
                                onClick={() => setResolveModalTarget(o)}
                                className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                              >
                                Resolve &rarr;
                              </Button>
                            )}

                            {o.status === "PendingParts" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAdvanceStatus(o)}
                                className="h-8 rounded-lg text-xs font-semibold"
                              >
                                Resume
                              </Button>
                            )}

                            {o.status === "Resolved" && (
                              <span className="text-emerald-600 font-bold text-xs flex items-center gap-1 mr-2">
                                <Check className="size-3.5" />
                                Completed
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDelete(o.id)}
                              className="p-1.5 text-muted-foreground hover:text-destructive transition rounded-lg hover:bg-destructive/10 cursor-pointer"
                              title="Delete Work Order"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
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

      {/* TAB 2: TECHNICIANS WORKLOAD */}
      {activeTab === "technicians" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data?.technicianWorkload.map((tech) => (
              <div
                key={tech.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 font-bold text-sm">
                      {tech.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-foreground">
                        {tech.fullName}
                      </h4>
                      <p className="text-xs text-muted-foreground font-mono">
                        {tech.staffCode} • {tech.shift || "Facilities Shift"}
                      </p>
                    </div>
                  </div>

                  <span className="size-2.5 rounded-full bg-emerald-500" />
                </div>

                <div className="grid grid-cols-2 gap-2 text-center pt-2 border-t border-border">
                  <div className="rounded-xl bg-orange-500/10 border border-orange-500/20 p-2.5">
                    <span className="text-[10px] font-bold text-orange-700 dark:text-orange-400 uppercase tracking-wider block">
                      Active Repairs
                    </span>
                    <span className="text-xl font-black text-orange-600 dark:text-orange-400">
                      {tech.activeOrders}
                    </span>
                  </div>

                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-2.5">
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                      Resolved
                    </span>
                    <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                      {tech.resolvedOrders}
                    </span>
                  </div>
                </div>

                {tech.phone && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-1">
                    <Phone className="size-3.5" />
                    {tech.phone}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE WORK ORDER MODAL */}
      {createModalOpen && (
        <CreateWorkOrderModal
          rooms={allRooms}
          staff={staffList}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={() => {
            setCreateModalOpen(false);
            loadDashboardData();
            loadOrdersData();
          }}
        />
      )}

      {/* RESOLVE WORK ORDER MODAL */}
      {resolveModalTarget && (
        <ResolveModal
          order={resolveModalTarget}
          onClose={() => setResolveModalTarget(null)}
          onSuccess={() => {
            setResolveModalTarget(null);
            loadDashboardData();
            loadOrdersData();
          }}
        />
      )}

      {/* ASSIGN TECHNICIAN MODAL */}
      {assignModalTarget && (
        <AssignTechnicianModal
          order={assignModalTarget}
          staff={staffList}
          onClose={() => setAssignModalTarget(null)}
          onSuccess={() => {
            setAssignModalTarget(null);
            loadDashboardData();
            loadOrdersData();
          }}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// SUB-MODALS
// -------------------------------------------------------------

function CreateWorkOrderModal({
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
  const [title, setTitle] = useState("");
  const [targetType, setTargetType] = useState<"room" | "public">("room");
  const [roomId, setRoomId] = useState("");
  const [customLocation, setCustomLocation] = useState("");
  const [severity, setSeverity] = useState("Medium");
  const [technician, setTechnician] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedRoom = rooms.find((r) => r.id === roomId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a work order title.");
      return;
    }

    const locationStr =
      targetType === "room"
        ? selectedRoom
          ? `Room #${selectedRoom.roomNumber}`
          : "Hotel Room"
        : customLocation.trim() || "Public Hotel Area";

    const matchedTech = staff.find((s) => s.fullName === technician);

    try {
      setSubmitting(true);
      await createMaintenanceWorkOrder({
        title: title.trim(),
        location: locationStr,
        roomId: targetType === "room" && roomId ? roomId : undefined,
        severity,
        assignedTechnician: technician || "Maintenance Staff",
        assignedUserId: matchedTech?.userId || undefined,
        description: description.trim(),
      });
      window.dispatchEvent(new Event("velora:notifications-updated"));
      toast.success("Maintenance work order logged successfully!");
      onSuccess();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create work order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-lg font-bold text-foreground">Log Maintenance Work Order</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Defect Title / Issue *
            </label>
            <Input
              required
              placeholder="e.g. Master Bath Pressure Valve Leaking, HVAC Thermostat Error..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Location Type
              </label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as "room" | "public")}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="room">Hotel Guest Room</option>
                <option value="public">Corridor / Public Area</option>
              </select>
            </div>

            <div>
              {targetType === "room" ? (
                <>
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
                        Room #{r.roomNumber} - {r.name} [{r.status}]
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Area Description *
                  </label>
                  <Input
                    required
                    placeholder="e.g. 2nd Floor Corridor East, Lobby Restroom..."
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    className="rounded-xl"
                  />
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="Critical">Critical (Auto-Lock Room / Blocked)</option>
                <option value="High">High (Maintenance Queue Lock)</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Assign Technician
              </label>
              <select
                value={technician}
                onChange={(e) => setTechnician(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="">-- Auto-assign (Maintenance Staff) --</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.fullName}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(severity === "Critical" || severity === "High") && targetType === "room" && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-300">
              <span className="font-bold flex items-center gap-1.5 mb-0.5">
                <ShieldAlert className="size-4 shrink-0" />
                Automatic Room Status Lock Triggered
              </span>
              This room will automatically be placed in <strong>{severity === "Critical" ? "Blocked" : "Maintenance"}</strong> status, preventing Front Desk check-ins until repaired.
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Defect Description & Diagnostic Notes
            </label>
            <textarea
              rows={3}
              placeholder="Provide repair instructions, observed leak points, breaker box references..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-2xl border border-input bg-background p-3 text-xs text-foreground focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="font-semibold">
              {submitting ? "Logging..." : "Create Work Order"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ResolveModal({
  order,
  onClose,
  onSuccess,
}: {
  order: MaintenanceWorkOrder;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [nextRoomStatus, setNextRoomStatus] = useState("Cleaning");
  const [submitting, setSubmitting] = useState(false);

  const handleResolve = async () => {
    try {
      setSubmitting(true);
      const res = await resolveMaintenanceWorkOrder(order.id, {
        resolutionNotes: notes.trim(),
        nextRoomStatus,
      });
      toast.success(res.message);
      onSuccess();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to resolve work order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-emerald-500/30 bg-card p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
            <CheckCircle2 className="size-4" />
            Resolve Work Order
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
            ✕
          </button>
        </div>

        <div className="rounded-2xl border border-border bg-muted/40 p-3.5 space-y-1.5 text-xs">
          <p className="font-bold text-foreground text-sm">{order.title}</p>
          <p className="text-muted-foreground">Location: <strong>{order.location}</strong></p>
          <p className="text-muted-foreground">Technician: <strong>{order.assignedTechnician}</strong></p>
        </div>

        {order.roomId && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Unlock Room to Status
            </label>
            <select
              value={nextRoomStatus}
              onChange={(e) => setNextRoomStatus(e.target.value)}
              className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
            >
              <option value="Cleaning">Cleaning (Recommended: Wipe down & sanitize after repair)</option>
              <option value="Available">Available (Directly ready for check-in)</option>
              <option value="Maintenance">Keep in Maintenance</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Resolution Notes / Replaced Parts
          </label>
          <textarea
            rows={3}
            placeholder="Replaced pressure gasket, recalibrated thermostat sensor, tested 100% operational..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-2xl border border-input bg-background p-3 text-xs text-foreground focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleResolve}
            disabled={submitting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            {submitting ? "Resolving..." : "Confirm Resolution"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function AssignTechnicianModal({
  order,
  staff,
  onClose,
  onSuccess,
}: {
  order: MaintenanceWorkOrder;
  staff: Array<{ id: string; userId?: string | null; fullName: string }>;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [tech, setTech] = useState(order.assignedTechnician || "");
  const [submitting, setSubmitting] = useState(false);

  const handleAssign = async () => {
    if (!tech) {
      toast.error("Please select a technician.");
      return;
    }
    const matched = staff.find((s) => s.fullName === tech);
    try {
      setSubmitting(true);
      await assignMaintenanceTechnician(order.id, tech, matched?.userId || undefined);
      toast.success(`Work order reassigned to ${tech}`);
      window.dispatchEvent(new Event("velora:notifications-updated"));
      onSuccess();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reassign technician.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-foreground truncate">
          Reassign: {order.title}
        </h3>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Select Technician
          </label>
          <select
            value={tech}
            onChange={(e) => setTech(e.target.value)}
            className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
          >
            <option value="">-- Choose Technician --</option>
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
