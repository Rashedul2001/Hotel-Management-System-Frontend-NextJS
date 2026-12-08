"use client";

import React, { Suspense, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Building2,
  Clock,
  Edit,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Clock4,
  Lock,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  getStaffList,
  getStaffSummary,
  getDepartments,
  getDesignations,
  deleteStaff,
  getNameInitials,
  type StaffMember,
  type StaffSummary,
  type Department,
  type Designation,
} from "@/lib/staff-api";
import { StaffFormModal } from "@/components/pms/staff/staff-form-modal";
import { formatBDT } from "@/lib/dashboard-api";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { isAdminRole } from "@/lib/role-utils";
import { toast } from "sonner";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Employment Statuses" },
  { value: "Active", label: "Active" },
  { value: "On Leave", label: "On Leave" },
  { value: "Probation", label: "Probation" },
  { value: "Suspended", label: "Suspended" },
  { value: "Terminated", label: "Terminated" },
];

const SHIFT_FILTER_OPTIONS = [
  { value: "all", label: "All Shifts" },
  { value: "Morning", label: "Morning Shift" },
  { value: "Evening", label: "Evening Shift" },
  { value: "Night", label: "Night Shift" },
  { value: "General", label: "General (09:00 - 18:00)" },
  { value: "Flexible", label: "Flexible / On-Call" },
];

function StaffDepartmentParamSync({ onDeptParam }: { onDeptParam: (deptId: string) => void }) {
  const searchParams = useSearchParams();
  const paramDept = searchParams.get("departmentId") || "";

  useEffect(() => {
    if (paramDept) {
      onDeptParam(paramDept);
    }
  }, [paramDept, onDeptParam]);

  return null;
}

export default function StaffDirectoryPage() {
  const { user: currentUser } = useAuth();
  const userRoles = currentUser?.roles ?? [];
  const callerIsSuperAdmin = userRoles.includes(ROLES.SUPER_ADMIN);
  const isAdmin = isAdminRole(userRoles);
  const canViewSalary = isAdmin || userRoles.includes(ROLES.FINANCE_MANAGER);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [summary, setSummary] = useState<StaffSummary | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("all");
  const [shift, setShift] = useState("all");

  // Modals
  const [formOpen, setFormOpen] = useState(false);

  const handleDeptParam = useCallback((deptId: string) => {
    setDepartmentId(deptId);
  }, []);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);

  // Delete Confirm
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [listRes, summaryRes, deptsRes, desigsRes] = await Promise.all([
        getStaffList({
          search: search || undefined,
          departmentId: isAdmin && departmentId ? departmentId : undefined,
          status: status !== "all" ? status : undefined,
          shift: shift !== "all" ? shift : undefined,
          limit: 200,
        }),
        getStaffSummary(),
        getDepartments(),
        getDesignations(),
      ]);

      setStaffList(listRes.items);
      setSummary(summaryRes);
      setDepartments(deptsRes);
      setDesignations(desigsRes);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load staff directory.");
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, status, shift, isAdmin]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await deleteStaff(deleteId);
      toast.success(`Staff member '${deleteName}' deleted successfully.`);
      setDeleteOpen(false);
      loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete staff member.");
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (st: string) => {
    switch (st.toLowerCase()) {
      case "active":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
      case "on leave":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
      case "probation":
        return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20";
      case "suspended":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const departmentOptions = [
    { value: "", label: "All Departments" },
    ...departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
  ];

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <StaffDepartmentParamSync onDeptParam={handleDeptParam} />
      </Suspense>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Users className="w-7 h-7 text-primary" />
            Staff Directory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin
              ? "Manage hotel personnel, department affiliations, designations, and shifts."
              : `Department staff directory for ${currentUser?.department || currentUser?.departmentScope || "your assigned department"} (read-only).`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => loadData()} disabled={loading} className="gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          {isAdmin && (
            <Button
              size="sm"
              onClick={() => {
                setSelectedStaff(null);
                setFormOpen(true);
              }}
              className="gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Add Staff Member
            </Button>
          )}
        </div>
      </div>

      {!isAdmin && (
        <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-primary shrink-0" />
            <div>
              <span className="font-semibold text-foreground">
                Scoped Department View ({currentUser?.department || currentUser?.departmentScope || "Department"})
              </span>
              <span className="text-muted-foreground ml-1.5">
                — Showing personnel in your department only.{" "}
                {canViewSalary
                  ? "Salary information is visible to Finance Management."
                  : "Compensation & HR modifications are restricted to Admin / HR."}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Staff</span>
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">{summary?.totalStaff ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Across {summary?.totalDepartments ?? 0} departments</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active On Duty</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary?.activeStaff ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Available for operations</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">On Leave</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Clock4 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {summary?.onLeaveStaff ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Scheduled time-off</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">On Probation</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-sky-600 dark:text-sky-400">
            {summary?.probationStaff ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Recent hires under review</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-card border border-border shadow-sm space-y-3">
        <div className={`grid grid-cols-1 ${isAdmin ? "sm:grid-cols-4" : "sm:grid-cols-3"} gap-3`}>
          <div className="relative sm:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
            <Input
              placeholder="Search by name, code, phone, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          {isAdmin && (
            <div>
              <AppSelect
                value={departmentId}
                onValueChange={setDepartmentId}
                options={departmentOptions}
                className="h-9 rounded-md px-3 text-sm"
              />
            </div>
          )}

          <div>
            <AppSelect
              value={status}
              onValueChange={setStatus}
              options={STATUS_FILTER_OPTIONS}
              className="h-9 rounded-md px-3 text-sm"
            />
          </div>

          <div>
            <AppSelect
              value={shift}
              onValueChange={setShift}
              options={SHIFT_FILTER_OPTIONS}
              className="h-9 rounded-md px-3 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Staff Table */}
      <div className="rounded-2xl bg-card border border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
              <tr>
                <th className="px-2 py-2.5">Staff Member</th>
                <th className="px-1.5 py-2.5">Department</th>
                <th className="px-1.5 py-2.5">Designation</th>
                <th className="px-1.5 py-2.5">Shift</th>
                {canViewSalary && <th className="px-1.5 py-2.5">Salary</th>}
                <th className="px-1.5 py-2.5">Status</th>
                <th className="px-2 py-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={canViewSalary ? 7 : 6} className="px-5 py-12 text-center text-muted-foreground">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    Loading staff directory...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={canViewSalary ? 7 : 6} className="px-5 py-12 text-center text-muted-foreground">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    No staff members match the current filters.
                  </td>
                </tr>
              ) : (
                staffList.map((member) => (
                  <tr key={member.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="hidden xl:flex w-7 h-7 rounded-full bg-primary/10 text-primary font-semibold items-center justify-center text-[11px] shrink-0">
                          {getNameInitials(member.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground flex items-center gap-1 text-xs">
                            <span className="truncate max-w-[95px]">{member.fullName}</span>
                            <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-muted text-muted-foreground border border-border shrink-0">
                              {member.staffCode}
                            </span>
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-[140px]">
                            {member.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-1.5 py-2.5 text-xs">
                      {member.departmentName ? (
                        <div className="flex items-center gap-1 text-foreground">
                          <Building2 className="w-3 h-3 text-muted-foreground shrink-0 hidden xl:block" />
                          <span className="font-medium truncate max-w-[80px]" title={`${member.departmentName} (${member.departmentCode})`}>
                            {member.departmentName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Unassigned</span>
                      )}
                    </td>

                    <td className="px-1.5 py-2.5 text-xs">
                      <span className="font-medium text-foreground truncate block max-w-[88px]" title={member.designationTitle || "Staff"}>
                        {member.designationTitle || "Staff"}
                      </span>
                      {member.roles && member.roles.length > 0 ? (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {member.roles.map((r) => (
                            <span
                              key={r}
                              className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      ) : isAdmin ? (
                        <span className="text-[11px] text-muted-foreground/80 block mt-0.5 italic">
                          No portal login
                        </span>
                      ) : null}
                    </td>

                    <td className="px-1.5 py-2.5">
                      <div className="flex items-center gap-1 text-[11px] text-foreground whitespace-nowrap">
                        <span>{member.shift || "General"}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground mt-0.5 block">
                        {member.employmentType}
                      </span>
                    </td>

                    {canViewSalary && (
                      <td className="px-1.5 py-2.5 text-[11px] font-medium text-foreground whitespace-nowrap">
                        {member.isSalaryRedacted
                          ? "Restricted"
                          : member.salary
                          ? formatBDT(member.salary)
                          : "—"}
                      </td>
                    )}

                    <td className="px-1.5 py-2.5">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${getStatusBadge(
                          member.status
                        )}`}
                      >
                        {member.status}
                      </span>
                    </td>

                    <td className="px-2 py-2.5 text-right whitespace-nowrap">
                      {member.isProtectedSuperAdmin && !callerIsSuperAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                          <Lock className="w-3 h-3" /> Protected
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/pms/staff/profiles?id=${member.id}`}>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="View Profile">
                              <Eye className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                            </Button>
                          </Link>

                          {isAdmin && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Edit Staff Member"
                                onClick={() => {
                                  setSelectedStaff(member);
                                  setFormOpen(true);
                                }}
                              >
                                <Edit className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                title="Delete Staff Member"
                                onClick={() => {
                                  setDeleteId(member.id);
                                  setDeleteName(member.fullName);
                                  setDeleteOpen(true);
                                }}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAdmin && (
        <>
          <StaffFormModal
            open={formOpen}
            onClose={() => setFormOpen(false)}
            staff={selectedStaff}
            departments={departments}
            designations={designations}
            onSuccess={loadData}
          />

          <ConfirmModal
            isOpen={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            onConfirm={handleDeleteConfirm}
            title="Delete Staff Member"
            description={`Are you sure you want to delete ${deleteName}? This will remove their record from the staff directory.`}
            confirmText="Delete Staff Member"
            isDestructive={true}
            isLoading={deleting}
          />
        </>
      )}
    </div>
  );
}
