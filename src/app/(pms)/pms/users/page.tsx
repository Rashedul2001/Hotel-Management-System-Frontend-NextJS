"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  UserPlus,
  Search,
  RefreshCw,
  Building2,
  KeyRound,
  Shield,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Users,
  Phone,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { formatBdDateTime } from "@/lib/date-utils";
import {
  getManagedUsers,
  getRoles,
  deleteManagedUser,
  toggleUserStatus,
  verifyUserPhoneManually,
  type ManagedUser,
  type RoleItem,
} from "@/lib/users-roles-api";
import {
  getDepartments,
  getDesignations,
  getStaffList,
  type Department,
  type Designation,
  type StaffMember,
} from "@/lib/staff-api";
import { UserFormModal } from "@/components/pms/users/user-form-modal";
import { ResetPasswordModal } from "@/components/pms/users/reset-password-modal";
import { AssignRolesModal } from "@/components/pms/users/assign-roles-modal";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { toast } from "sonner";

const PAGE_SIZE_OPTIONS = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
];

function isUserLocked(user: ManagedUser, callerIsSuperAdmin: boolean): boolean {
  return Boolean(
    user.isProtectedSuperAdmin ||
      (!callerIsSuperAdmin && user.roles.includes(ROLES.SUPER_ADMIN))
  );
}

function getRoleBadgeClass(role: string): string {
  const normalized = role.toLowerCase();
  if (normalized === "superadmin") {
    return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
  }
  if (normalized === "admin") {
    return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
  }
  return "bg-muted text-muted-foreground border-border";
}

function getVisiblePages(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push("ellipsis");

  pages.push(totalPages);
  return pages;
}

function UserAvatarAndInfo({
  user,
  onTogglePhoneVerified,
}: {
  user: ManagedUser;
  onTogglePhoneVerified: (user: ManagedUser) => void;
}) {
  return (
    <div className="flex items-start gap-2.5 w-full min-w-0">
      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">
        {user.fullName ? user.fullName[0].toUpperCase() : "U"}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-foreground text-sm leading-tight truncate">
          {user.fullName}
        </div>
        <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5 min-w-0">
          <span className="truncate">{user.email}</span>
          {user.emailConfirmed && (
            <span
              className="shrink-0 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-medium"
              title="Email Verified"
            >
              Verified
            </span>
          )}
        </div>
        {user.phoneNumber && (
          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5 mt-1">
            <span className="font-mono">{user.phoneNumber}</span>
            <button
              type="button"
              onClick={() => onTogglePhoneVerified(user)}
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border transition cursor-pointer ${
                user.phoneNumberConfirmed
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20"
              }`}
              title="Click to manually verify or unverify phone number after phone call"
            >
              {user.phoneNumberConfirmed ? "✓ Phone" : "Verify Phone"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function UserRoleBadges({ roles }: { roles: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((r) => (
        <span
          key={r}
          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${getRoleBadgeClass(r)}`}
        >
          {r}
        </span>
      ))}
    </div>
  );
}

function UserDeptAndStaffInfo({ user }: { user: ManagedUser }) {
  return (
    <div className="space-y-1 min-w-0">
      {user.departmentName ? (
        <div className="flex items-center gap-1.5 text-xs text-foreground min-w-0">
          <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="truncate">{user.departmentName}</span>
          {user.departmentCode && (
            <span className="font-mono text-[10px] text-muted-foreground shrink-0">
              ({user.departmentCode})
            </span>
          )}
        </div>
      ) : (
        <span className="text-xs text-muted-foreground italic block">No department</span>
      )}

      {user.linkedStaffCode ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground border border-border">
            {user.linkedStaffCode}
          </span>
          {user.designationTitle && (
            <span className="text-[11px] text-muted-foreground truncate">
              {user.designationTitle}
            </span>
          )}
        </div>
      ) : (
        <span className="text-[11px] text-muted-foreground italic block">Unlinked profile</span>
      )}
    </div>
  );
}

function UserStatusButton({
  user,
  locked,
  onToggle,
}: {
  user: ManagedUser;
  locked: boolean;
  onToggle: (user: ManagedUser) => void;
}) {
  return (
    <button
      type="button"
      disabled={locked}
      onClick={() => !locked && onToggle(user)}
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
        user.isActive
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 hover:bg-rose-500/20"
      }`}
      title={locked ? "Protected SuperAdmin Account" : "Click to toggle status"}
    >
      {user.isActive ? (
        <>
          <Unlock className="w-3 h-3" />
          Active
        </>
      ) : (
        <>
          <Lock className="w-3 h-3" />
          Suspended
        </>
      )}
    </button>
  );
}

function UserActionButtons({
  user,
  locked,
  showLabels = false,
  onTogglePhoneVerified,
  onAssignRoles,
  onResetPassword,
  onEdit,
  onDelete,
}: {
  user: ManagedUser;
  locked: boolean;
  showLabels?: boolean;
  onTogglePhoneVerified: (user: ManagedUser) => void;
  onAssignRoles: (user: ManagedUser) => void;
  onResetPassword: (user: ManagedUser) => void;
  onEdit: (user: ManagedUser) => void;
  onDelete: (user: ManagedUser) => void;
}) {
  if (locked) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 text-[11px] font-semibold text-purple-600 dark:text-purple-400 whitespace-nowrap">
        <Lock className="w-3 h-3" /> Protected
      </span>
    );
  }

  const btnClass = showLabels ? "h-8 px-2.5 text-xs gap-1.5" : "h-7 w-7 p-0";

  return (
    <div className={`flex items-center ${showLabels ? "flex-wrap gap-1.5" : "justify-end gap-0.5"}`}>
      <Button
        variant={showLabels ? "outline" : "ghost"}
        size="sm"
        className={btnClass}
        title={user.phoneNumberConfirmed ? "Mark Phone as Unverified" : "Manual Phone Verification (Call Guest)"}
        onClick={() => onTogglePhoneVerified(user)}
      >
        <Phone
          className={`w-3.5 h-3.5 ${
            user.phoneNumberConfirmed ? "text-emerald-600" : "text-amber-500 hover:text-amber-600"
          }`}
        />
        {showLabels && <span>{user.phoneNumberConfirmed ? "Unverify" : "Verify"}</span>}
      </Button>

      <Button
        variant={showLabels ? "outline" : "ghost"}
        size="sm"
        className={btnClass}
        title="Assign Roles"
        onClick={() => onAssignRoles(user)}
      >
        <Shield className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
        {showLabels && <span>Roles</span>}
      </Button>

      <Button
        variant={showLabels ? "outline" : "ghost"}
        size="sm"
        className={btnClass}
        title="Reset Password"
        onClick={() => onResetPassword(user)}
      >
        <KeyRound className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
        {showLabels && <span>Reset</span>}
      </Button>

      <Button
        variant={showLabels ? "outline" : "ghost"}
        size="sm"
        className={btnClass}
        title="Edit User"
        onClick={() => onEdit(user)}
      >
        <Edit className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
        {showLabels && <span>Edit</span>}
      </Button>

      <Button
        variant={showLabels ? "outline" : "ghost"}
        size="sm"
        className={`${btnClass} text-destructive hover:text-destructive`}
        title="Delete User"
        onClick={() => onDelete(user)}
      >
        <Trash2 className="w-3.5 h-3.5" />
        {showLabels && <span>Delete</span>}
      </Button>
    </div>
  );
}

function UsersManagementContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const { user: currentUser } = useAuth();
  const callerIsSuperAdmin = currentUser?.roles?.includes(ROLES.SUPER_ADMIN) ?? false;

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [selectedRoleOverride, setSelectedRoleOverride] = useState<string | null>(null);
  const selectedRole = selectedRoleOverride ?? (roleParam || "all");
  const [selectedDept, setSelectedDept] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetTargetUser, setResetTargetUser] = useState<ManagedUser | null>(null);

  const [rolesModalOpen, setRolesModalOpen] = useState(false);
  const [rolesTargetUser, setRolesTargetUser] = useState<ManagedUser | null>(null);

  // Delete
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadMetadata = useCallback(async () => {
    try {
      const [rolesRes, deptsRes, desigsRes, staffRes] = await Promise.all([
        getRoles(),
        getDepartments(),
        getDesignations(),
        getStaffList({ limit: 200 }),
      ]);
      setRoles(rolesRes);
      setDepartments(deptsRes);
      setDesignations(desigsRes);
      setStaffList(staffRes.items);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load reference data.");
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const usersRes = await getManagedUsers({
        search: search.trim() || undefined,
        role: selectedRole !== "all" ? selectedRole : undefined,
        departmentId: selectedDept || undefined,
        page,
        limit: pageSize,
      });

      const resolvedTotal = usersRes.total ?? usersRes.items.length;
      const resolvedLimit = usersRes.limit || pageSize;
      const resolvedTotalPages =
        usersRes.totalPages ?? Math.max(1, Math.ceil(resolvedTotal / resolvedLimit));

      setUsers(usersRes.items);
      setTotalUsers(resolvedTotal);
      setActiveUsersCount(
        usersRes.activeCount ?? usersRes.items.filter((u) => u.isActive).length
      );
      setTotalPages(resolvedTotalPages);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load user accounts.");
    } finally {
      setLoading(false);
    }
  }, [search, selectedRole, selectedDept, page, pageSize]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadMetadata(), loadUsers()]);
  }, [loadMetadata, loadUsers]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadMetadata(), 0);
    return () => window.clearTimeout(t);
  }, [loadMetadata]);

  useEffect(() => {
    const delay = search ? 200 : 0;
    const t = window.setTimeout(() => void loadUsers(), delay);
    return () => window.clearTimeout(t);
  }, [loadUsers, search]);

  const handleToggleActive = async (user: ManagedUser) => {
    try {
      const next = !user.isActive;
      await toggleUserStatus(user.id, next);
      toast.success(next ? `User '${user.fullName}' activated.` : `User '${user.fullName}' suspended.`);
      void loadUsers();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle user status.");
    }
  };

  const handleTogglePhoneVerified = async (user: ManagedUser) => {
    try {
      const nextVerified = !user.phoneNumberConfirmed;
      const res = await verifyUserPhoneManually(user.id, nextVerified);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, phoneNumberConfirmed: res.phoneNumberConfirmed } : u))
      );
      toast.success(res.message || "Phone verification updated.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update phone verification.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await deleteManagedUser(deleteId);
      toast.success(`User '${deleteName}' deleted successfully.`);
      setDeleteOpen(false);
      if (users.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
        void loadMetadata();
      } else {
        void refreshAll();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user account.");
    } finally {
      setDeleting(false);
    }
  };

  const openAssignRoles = (user: ManagedUser) => {
    setRolesTargetUser(user);
    setRolesModalOpen(true);
  };

  const openResetPassword = (user: ManagedUser) => {
    setResetTargetUser(user);
    setResetModalOpen(true);
  };

  const openEditUser = (user: ManagedUser) => {
    setEditingUser(user);
    setUserModalOpen(true);
  };

  const openDeleteUser = (user: ManagedUser) => {
    setDeleteId(user.id);
    setDeleteName(user.fullName);
    setDeleteOpen(true);
  };

  const hasActiveFilters = Boolean(search.trim() || selectedRole !== "all" || selectedDept);
  const startItem = totalUsers === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalUsers);
  const visiblePages = getVisiblePages(page, totalPages);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-primary shrink-0" />
            System User Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Administer PMS login accounts, grant security roles, reset credentials, and link employee profiles.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void refreshAll()} disabled={loading} className="gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={() => {
              setEditingUser(null);
              setUserModalOpen(true);
            }}
            className="gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Create User Account
          </Button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Users</span>
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">{totalUsers}</div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {hasActiveFilters ? "Matching filters" : "Registered accounts"}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active Logins</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{activeUsersCount}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Permitted access</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Configured Roles</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-600 dark:text-purple-400">{roles.length}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Security role tiers</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Departments</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-sky-600 dark:text-sky-400">{departments.length}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Operational units</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-card border border-border shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or username..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9 h-9"
          />
        </div>

        <div>
          <AppSelect
            value={selectedRole}
            onValueChange={(value) => {
              setSelectedRoleOverride(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All Security Roles" },
              ...roles.map((r) => ({ value: r.name, label: r.name })),
            ]}
            placeholder="All Security Roles"
            className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          />
        </div>

        <div>
          <AppSelect
            value={selectedDept}
            onValueChange={(value) => {
              setSelectedDept(value);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Departments" },
              ...departments.map((d) => ({
                value: String(d.id),
                label: `${d.name} (${d.code})`,
              })),
            ]}
            placeholder="All Departments"
            className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          />
        </div>
      </div>

      {/* Users List Card (Desktop Table + Mobile Cards + Pagination) */}
      <div className="rounded-2xl bg-card border border-border shadow-sm overflow-hidden">
        {/* List Subheader & Page Size Selector */}
        <div className="px-4 py-3 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-muted-foreground">
            {totalUsers > 0 ? (
              <>
                Showing <span className="font-semibold text-foreground">{startItem}–{endItem}</span> of{" "}
                <span className="font-semibold text-foreground">{totalUsers}</span> account{totalUsers === 1 ? "" : "s"}
              </>
            ) : (
              "No user accounts found"
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Rows per page:</span>
            <div className="w-28">
              <AppSelect
                value={String(pageSize)}
                onValueChange={(value) => {
                  setPageSize(Number(value));
                  setPage(1);
                }}
                options={PAGE_SIZE_OPTIONS}
                placeholder="10 / page"
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="px-5 py-12 text-center text-muted-foreground text-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
            Loading system user accounts...
          </div>
        ) : users.length === 0 ? (
          <div className="px-5 py-12 text-center text-muted-foreground text-sm">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
            No user accounts match your search.
          </div>
        ) : (
          <>
            {/* Mobile / Tablet Card View (< lg) */}
            <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-4 md:p-4 divide-border">
              {users.map((user) => {
                const locked = isUserLocked(user, callerIsSuperAdmin);
                return (
                  <div
                    key={user.id}
                    className="p-4 space-y-3 hover:bg-muted/20 transition-colors md:rounded-xl md:border md:border-border md:bg-card"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <UserAvatarAndInfo user={user} onTogglePhoneVerified={handleTogglePhoneVerified} />
                      </div>
                      <UserStatusButton user={user} locked={locked} onToggle={handleToggleActive} />
                    </div>

                    <div className="rounded-xl bg-muted/30 border border-border/60 p-3 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Roles
                        </span>
                        <UserRoleBadges roles={user.roles} />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          Department & Staff
                        </span>
                        <UserDeptAndStaffInfo user={user} />
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Last Login
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {user.lastLoginAt ? formatBdDateTime(user.lastLoginAt) : "Never"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-0.5 flex justify-end">
                      <UserActionButtons
                        user={user}
                        locked={locked}
                        showLabels={true}
                        onTogglePhoneVerified={handleTogglePhoneVerified}
                        onAssignRoles={openAssignRoles}
                        onResetPassword={openResetPassword}
                        onEdit={openEditUser}
                        onDelete={openDeleteUser}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= lg) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full min-w-[840px] table-fixed text-left text-sm">
                <thead className="bg-muted/50 border-b border-border text-[11px] uppercase text-muted-foreground font-semibold tracking-wider">
                  <tr>
                    <th className="px-4 py-3">User Details</th>
                    <th className="px-3 py-3 w-[140px]">Roles</th>
                    <th className="px-3 py-3 w-[184px]">Department & Staff</th>
                    <th className="px-3 py-3 w-[140px]">Status & Activity</th>
                    <th className="px-3 py-3 w-[176px] text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((user) => {
                    const locked = isUserLocked(user, callerIsSuperAdmin);
                    return (
                      <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 align-top overflow-hidden">
                          <UserAvatarAndInfo user={user} onTogglePhoneVerified={handleTogglePhoneVerified} />
                        </td>

                        <td className="px-3 py-3 align-top overflow-hidden">
                          <UserRoleBadges roles={user.roles} />
                        </td>

                        <td className="px-3 py-3 align-top overflow-hidden">
                          <UserDeptAndStaffInfo user={user} />
                        </td>

                        <td className="px-3 py-3 align-top overflow-hidden">
                          <div className="space-y-1.5">
                            <UserStatusButton user={user} locked={locked} onToggle={handleToggleActive} />
                            <div className="flex items-start gap-1 text-[11px] text-muted-foreground tabular-nums leading-tight">
                              <Clock className="w-3 h-3 shrink-0 mt-0.5" />
                              <span>{user.lastLoginAt ? formatBdDateTime(user.lastLoginAt) : "Never logged in"}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3 align-top text-right whitespace-nowrap">
                          <UserActionButtons
                            user={user}
                            locked={locked}
                            onTogglePhoneVerified={handleTogglePhoneVerified}
                            onAssignRoles={openAssignRoles}
                            onResetPassword={openResetPassword}
                            onEdit={openEditUser}
                            onDelete={openDeleteUser}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination Bar */}
        <div className="px-4 py-3 border-t border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Page <span className="font-semibold text-foreground">{page}</span> of{" "}
            <span className="font-semibold text-foreground">{totalPages}</span>
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs gap-1"
              disabled={loading || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </Button>

            {visiblePages.map((item, idx) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-muted-foreground">
                  …
                </span>
              ) : (
                <Button
                  key={item}
                  variant={item === page ? "default" : "outline"}
                  size="sm"
                  className="h-8 min-w-[32px] px-2 text-xs tabular-nums"
                  disabled={loading}
                  onClick={() => setPage(item)}
                >
                  {item}
                </Button>
              )
            )}

            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs gap-1"
              disabled={loading || page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* User Form Modal */}
      <UserFormModal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        user={editingUser}
        roles={roles}
        departments={departments}
        designations={designations}
        staffList={staffList}
        onSuccess={() => void refreshAll()}
      />

      {/* Assign Roles Modal */}
      <AssignRolesModal
        open={rolesModalOpen}
        onClose={() => setRolesModalOpen(false)}
        user={rolesTargetUser}
        roles={roles}
        onSuccess={() => void refreshAll()}
      />

      {/* Reset Password Modal */}
      <ResetPasswordModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        user={resetTargetUser}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete User Account"
        description={`Are you sure you want to delete ${deleteName}? This will permanently remove their login credentials and authentication access.`}
        confirmText="Delete User"
        isDestructive={true}
        isLoading={deleting}
      />
    </div>
  );
}

export default function UsersManagementPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading user accounts...</div>}>
      <UsersManagementContent />
    </Suspense>
  );
}
