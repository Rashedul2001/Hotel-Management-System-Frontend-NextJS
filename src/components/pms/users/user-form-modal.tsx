"use client";

import React, { useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { Loader2, UserPlus, Save, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createManagedUser,
  updateManagedUser,
  type ManagedUser,
  type RoleItem,
} from "@/lib/users-roles-api";
import { type Department, type Designation, type StaffMember } from "@/lib/staff-api";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { toast } from "sonner";

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  user?: ManagedUser | null;
  roles: RoleItem[];
  departments: Department[];
  designations?: Designation[];
  staffList: StaffMember[];
  onSuccess: () => void;
}

type UserFormValues = {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  selectedRoles: string[];
  departmentId: string;
  designationId: string;
  linkedStaffId: string;
  createStaffProfile: boolean;
  isActive: boolean;
};

export function UserFormModal({
  open,
  onClose,
  user,
  roles,
  departments,
  designations = [],
  staffList,
  onSuccess,
}: UserFormModalProps) {
  const { user: currentUser } = useAuth();
  const callerIsSuperAdmin = currentUser?.roles?.includes(ROLES.SUPER_ADMIN) ?? false;
  const assignableRoles = callerIsSuperAdmin
    ? roles
    : roles.filter((r) => r.name !== ROLES.SUPER_ADMIN);
  const isEdit = Boolean(user);

  const form = useForm<UserFormValues>({
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      phoneNumber: "",
      selectedRoles: [ROLES.STAFF],
      departmentId: "",
      designationId: "",
      linkedStaffId: "",
      createStaffProfile: false,
      isActive: true,
    },
  });

  const watchedDeptId = useWatch({ control: form.control, name: "departmentId" });
  const watchedLinkedStaffId = useWatch({ control: form.control, name: "linkedStaffId" });
  const watchedRoles = useWatch({ control: form.control, name: "selectedRoles" });

  useEffect(() => {
    if (!open) return;
    if (user) {
      form.reset({
        fullName: user.fullName || "",
        email: user.email || "",
        password: "",
        phoneNumber: user.phoneNumber || "",
        selectedRoles: user.roles || [],
        departmentId: user.departmentId || "",
        designationId: user.designationId || "",
        linkedStaffId: user.linkedStaffId || "",
        createStaffProfile: false,
        isActive: user.isActive,
      });
    } else {
      form.reset({
        fullName: "",
        email: "",
        password: "",
        phoneNumber: "",
        selectedRoles: [ROLES.STAFF],
        departmentId: departments[0]?.id || "",
        designationId: "",
        linkedStaffId: "",
        createStaffProfile: false,
        isActive: true,
      });
    }
  }, [user, open, departments, form]);

  const availableStaff = staffList.filter(
    (s) => !s.userId || s.userId === user?.id || s.id === user?.linkedStaffId
  );

  const filteredDesignations = designations.filter((dg) => {
    if (dg.isActive === false && dg.id !== user?.designationId) return false;
    if (!watchedDeptId) return true;
    return !dg.departmentId || dg.departmentId === watchedDeptId;
  });

  const handleStaffSelect = (staffId: string) => {
    form.setValue("linkedStaffId", staffId);
    if (staffId) {
      form.setValue("createStaffProfile", false);
      const match = staffList.find((s) => s.id === staffId);
      if (match) {
        if (!form.getValues("fullName")) form.setValue("fullName", match.fullName);
        if (!form.getValues("email")) form.setValue("email", match.email);
        if (!form.getValues("phoneNumber")) form.setValue("phoneNumber", match.phone);
        if (match.departmentId) form.setValue("departmentId", match.departmentId);
        if (match.designationId) form.setValue("designationId", match.designationId);
        if (!isEdit && match.designationDefaultRole) {
          const suggested =
            match.designationDefaultRole === ROLES.SUPER_ADMIN && !callerIsSuperAdmin
              ? ROLES.ADMIN
              : match.designationDefaultRole;
          form.setValue("selectedRoles", [suggested]);
        }
      }
    }
  };

  const handleDepartmentChange = (deptId: string) => {
    form.setValue("departmentId", deptId);
    const currentDesigId = form.getValues("designationId");
    const stillValid = currentDesigId
      ? designations.some((d) => d.id === currentDesigId && (!deptId || !d.departmentId || d.departmentId === deptId))
      : false;
    if (!stillValid) {
      form.setValue("designationId", "");
    }
  };

  const hasNonGuestRole = (watchedRoles || []).some((r) => r !== ROLES.GUEST);

  const handleSubmit = async (values: UserFormValues) => {
    if (!values.fullName.trim() || !values.email.trim()) {
      toast.error("Full Name and Email are required.");
      return;
    }

    if (!isEdit && values.selectedRoles.length === 0) {
      toast.error("Select at least one system role.");
      return;
    }

    if (
      values.selectedRoles.includes(ROLES.GUEST) &&
      values.selectedRoles.some((r) => r !== ROLES.GUEST)
    ) {
      toast.error("Guest role cannot be combined with internal PMS roles.");
      return;
    }

    if (!isEdit && (!values.password || values.password.length < 6)) {
      toast.error("Password is required and must be at least 6 characters.");
      return;
    }

    try {
      if (isEdit && user) {
        await updateManagedUser(user.id, {
          fullName: values.fullName.trim(),
          email: values.email.trim().toLowerCase(),
          phoneNumber: values.phoneNumber.trim() || undefined,
          departmentId: values.departmentId || undefined,
          designationId: values.designationId || undefined,
          linkedStaffId: values.linkedStaffId || undefined,
          unlinkStaff: Boolean(user.linkedStaffId && !values.linkedStaffId),
          isActive: values.isActive,
        });
        toast.success(`User '${values.fullName}' updated successfully.`);
      } else {
        await createManagedUser({
          fullName: values.fullName.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
          phoneNumber: values.phoneNumber.trim() || undefined,
          roles: values.selectedRoles,
          departmentId: values.departmentId || undefined,
          designationId: values.designationId || undefined,
          linkedStaffId: values.linkedStaffId || undefined,
          createStaffProfile: Boolean(!values.linkedStaffId && values.createStaffProfile && hasNonGuestRole),
          isActive: values.isActive,
        });
        toast.success(`User account for '${values.fullName}' created.`);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save user account.");
    }
  };

  const staffSelectOptions = [
    { value: "", label: isEdit ? "Unlinked (No Employee Record)" : "Independent account (or select unlinked employee)..." },
    ...availableStaff.map((s) => ({
      value: s.id,
      label: `${s.staffCode} - ${s.fullName} (${s.departmentName || "Unassigned"} - ${s.designationTitle || "Staff"})`,
    })),
  ];

  const departmentOptions = [
    { value: "", label: "No Department Assigned" },
    ...departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
  ];

  const designationOptions = [
    { value: "", label: "Select Designation (Optional)..." },
    ...filteredDesignations.map((dg) => ({
      value: dg.id,
      label: `${dg.title}${dg.level ? ` (${dg.level})` : ""}`,
    })),
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !form.formState.isSubmitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-2xl p-6 gap-0">
        <div className="flex items-center gap-3 pb-4 border-b border-border pr-8">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {isEdit ? `Edit User: ${user?.fullName}` : "Create System User Account"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Provision authenticated hotel PMS accounts, fixed role assignments, and employee links.
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-5 space-y-4">
          {/* Link to Existing Staff */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
              Linked Employee Profile (1:1 Sync)
            </label>
            <Controller
              control={form.control}
              name="linkedStaffId"
              render={({ field }) => (
                <AppSelect
                  value={field.value}
                  onValueChange={handleStaffSelect}
                  options={staffSelectOptions}
                  className="h-9 rounded-md px-3 text-sm"
                />
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Full Name *</label>
              <Input
                required
                placeholder="e.g. Liam Chowdhury"
                {...form.register("fullName", { required: true })}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Email Address (Login) *</label>
              <Input
                required
                type="email"
                placeholder="liam@velora.com"
                {...form.register("email", { required: true })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isEdit ? (
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Password *</label>
                <Input
                  required
                  type="password"
                  placeholder="Min. 6 characters"
                  {...form.register("password", { required: !isEdit })}
                />
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Password</label>
                <p className="text-xs text-muted-foreground pt-2">
                  Use the &quot;Reset Password&quot; action in the table to modify user credentials.
                </p>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Phone Number</label>
              <Input
                placeholder="+880 1800-000000"
                {...form.register("phoneNumber")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Department Affiliation</label>
              <Controller
                control={form.control}
                name="departmentId"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={handleDepartmentChange}
                    options={departmentOptions}
                    className="h-9 rounded-md px-3 text-sm"
                  />
                )}
              />
            </div>

            {designations.length > 0 && (Boolean(watchedLinkedStaffId) || !isEdit) && (
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Staff Designation</label>
                <Controller
                  control={form.control}
                  name="designationId"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={designationOptions}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
              </div>
            )}
          </div>

          {!isEdit && !watchedLinkedStaffId && hasNonGuestRole && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-primary/5 border border-primary/20">
              <Controller
                control={form.control}
                name="createStaffProfile"
                render={({ field }) => (
                  <Checkbox
                    id="user-create-staff"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  />
                )}
              />
              <label htmlFor="user-create-staff" className="text-xs font-medium text-foreground cursor-pointer">
                Also create an employee record in Staff Directory &amp; Payroll
              </label>
            </div>
          )}

          {/* Fixed System Roles */}
          {!isEdit && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                Assigned Security Roles
              </label>
              <Controller
                control={form.control}
                name="selectedRoles"
                render={({ field }) => {
                  const selected = field.value || [];
                  const toggleRole = (roleName: string) => {
                    if (selected.includes(roleName)) {
                      field.onChange(selected.filter((r) => r !== roleName));
                    } else if (roleName === ROLES.GUEST) {
                      field.onChange([ROLES.GUEST]);
                    } else {
                      field.onChange([...selected.filter((r) => r !== ROLES.GUEST), roleName]);
                    }
                  };
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {assignableRoles.map((r) => {
                        const checked = selected.includes(r.name);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => toggleRole(r.name)}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                              checked
                                ? "border-primary bg-primary/10 text-primary font-medium"
                                : "border-border hover:border-muted-foreground/30 text-foreground"
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                checked ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40"
                              }`}
                            >
                              {checked && <span className="text-[10px] font-bold">✓</span>}
                            </div>
                            <span className="text-xs truncate">{r.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                }}
              />
            </div>
          )}

          {/* Account Status */}
          <div className="flex items-center gap-2 pt-2 border-t border-border">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Checkbox
                  id="user-active"
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              )}
            />
            <label htmlFor="user-active" className="text-xs font-medium text-foreground cursor-pointer">
              Account is Active and allowed to sign in to PMS (syncs with Staff status)
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose} disabled={form.formState.isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting} className="gap-2">
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                <>
                  <Save className="w-4 h-4" />
                  Save User
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Create User
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
