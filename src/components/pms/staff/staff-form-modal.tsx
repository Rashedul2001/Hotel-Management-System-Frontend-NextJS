"use client";

import React, { useEffect, useRef } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { Loader2, UserPlus, Save, Briefcase, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { IsoDatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createStaff,
  updateStaff,
  type StaffMember,
  type Department,
  type Designation,
} from "@/lib/staff-api";
import { PMS_STAFF_ROLE_OPTIONS, ROLES } from "@/lib/roles";
import { useAuth } from "@/providers/AuthContext";
import { toast } from "sonner";

interface StaffFormModalProps {
  open: boolean;
  onClose: () => void;
  staff?: StaffMember | null;
  departments: Department[];
  designations: Designation[];
  onSuccess: () => void;
}

type StaffFormValues = {
  staffCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  departmentId: string;
  designationId: string;
  employmentType: string;
  status: string;
  shift: string;
  salary: string;
  bonusAllowance: string;
  deductions: string;
  paymentMethod: string;
  bankName: string;
  bankAccountNumber: string;
  bankRoutingOrBranch: string;
  nationalId: string;
  taxId: string;
  hireDate: string;
  emergencyContact: string;
  emergencyPhone: string;
  address: string;
  notes: string;
  createUserAccount: boolean;
  unlinkUser: boolean;
  role: string;
  password: string;
};

const EMPLOYMENT_TYPE_OPTIONS = [
  { value: "Full-time", label: "Full-time" },
  { value: "Part-time", label: "Part-time" },
  { value: "Contract", label: "Contract" },
  { value: "Intern", label: "Intern" },
  { value: "Seasonal", label: "Seasonal" },
];

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: "Active", label: "Active" },
  { value: "On Leave", label: "On Leave" },
  { value: "Probation", label: "Probation" },
  { value: "Suspended", label: "Suspended" },
  { value: "Terminated", label: "Terminated" },
];

const SHIFT_OPTIONS = [
  { value: "Morning (7:00 AM - 3:30 PM)", label: "Morning (7:00 AM - 3:30 PM)" },
  { value: "Evening (3:00 PM - 11:30 PM)", label: "Evening (3:00 PM - 11:30 PM)" },
  { value: "Night (11:00 PM - 7:30 AM)", label: "Night (11:00 PM - 7:30 AM)" },
  { value: "General (9:00 AM - 6:00 PM)", label: "General (9:00 AM - 6:00 PM)" },
  { value: "Flexible", label: "Flexible / On-Call" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "BankTransfer", label: "Bank Transfer" },
  { value: "Cash", label: "Cash Envelope" },
  { value: "MobileBanking", label: "Mobile Banking (bKash/Nagad)" },
];

function normalizeShiftOption(raw?: string | null): string {
  if (!raw) return "Morning (7:00 AM - 3:30 PM)";
  if (raw.includes("07:00") || raw.toLowerCase() === "morning") return "Morning (7:00 AM - 3:30 PM)";
  if (raw.includes("15:00") || raw.toLowerCase() === "evening") return "Evening (3:00 PM - 11:30 PM)";
  if (raw.includes("23:00") || raw.toLowerCase() === "night") return "Night (11:00 PM - 7:30 AM)";
  if (raw.includes("09:00") || raw.toLowerCase() === "general") return "General (9:00 AM - 6:00 PM)";
  return SHIFT_OPTIONS.some((o) => o.value === raw) ? raw : "Morning (7:00 AM - 3:30 PM)";
}

export function StaffFormModal({
  open,
  onClose,
  staff,
  departments,
  designations,
  onSuccess,
}: StaffFormModalProps) {
  const isEdit = Boolean(staff);
  const { user: currentUser } = useAuth();
  const callerIsSuperAdmin = currentUser?.roles?.includes(ROLES.SUPER_ADMIN) ?? false;
  const lastAutoSalaryRef = useRef<string>("");

  const roleOptions = callerIsSuperAdmin
    ? [...PMS_STAFF_ROLE_OPTIONS, { value: ROLES.SUPER_ADMIN, label: "SuperAdmin" }]
    : [...PMS_STAFF_ROLE_OPTIONS];

  const resolveSafeRole = (candidate?: string | null): string => {
    if (!candidate) return ROLES.STAFF;
    if (candidate === ROLES.SUPER_ADMIN && !callerIsSuperAdmin) return ROLES.ADMIN;
    return roleOptions.some((r) => r.value === candidate) ? candidate : ROLES.STAFF;
  };

  const form = useForm<StaffFormValues>({
    defaultValues: {
      staffCode: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      departmentId: "",
      designationId: "",
      employmentType: "Full-time",
      status: "Active",
      shift: "Morning (7:00 AM - 3:30 PM)",
      salary: "",
      bonusAllowance: "0",
      deductions: "0",
      paymentMethod: "BankTransfer",
      bankName: "",
      bankAccountNumber: "",
      bankRoutingOrBranch: "",
      nationalId: "",
      taxId: "",
      hireDate: new Date().toISOString().split("T")[0],
      emergencyContact: "",
      emergencyPhone: "",
      address: "",
      notes: "",
      createUserAccount: true,
      unlinkUser: false,
      role: ROLES.STAFF,
      password: "",
    },
  });

  const watchedDeptId = useWatch({ control: form.control, name: "departmentId" });
  const watchedCreateUser = useWatch({ control: form.control, name: "createUserAccount" });
  const watchedUnlinkUser = useWatch({ control: form.control, name: "unlinkUser" });

  useEffect(() => {
    if (!open) return;

    if (staff) {
      const currentRole = resolveSafeRole(staff.roles?.[0] ?? staff.designationDefaultRole);
      lastAutoSalaryRef.current = staff.salary ? String(staff.salary) : "";
      form.reset({
        staffCode: staff.staffCode || "",
        firstName: staff.firstName || "",
        lastName: staff.lastName || "",
        email: staff.email || "",
        phone: staff.phone || "",
        departmentId: staff.departmentId || "",
        designationId: staff.designationId || "",
        employmentType: staff.employmentType || "Full-time",
        status: staff.status || "Active",
        shift: normalizeShiftOption(staff.shift),
        salary: staff.salary ? staff.salary.toString() : "",
        bonusAllowance: staff.bonusAllowance != null ? staff.bonusAllowance.toString() : "0",
        deductions: staff.deductions != null ? staff.deductions.toString() : "0",
        paymentMethod: staff.paymentMethod || "BankTransfer",
        bankName: staff.bankName || "",
        bankAccountNumber: staff.bankAccountNumber || "",
        bankRoutingOrBranch: staff.bankRoutingOrBranch || "",
        nationalId: staff.nationalId || "",
        taxId: staff.taxId || "",
        hireDate: staff.hireDate ? staff.hireDate.split("T")[0] : new Date().toISOString().split("T")[0],
        emergencyContact: staff.emergencyContact || "",
        emergencyPhone: staff.emergencyPhone || "",
        address: staff.address || "",
        notes: staff.notes || "",
        createUserAccount: Boolean(staff.userId),
        unlinkUser: false,
        role: currentRole,
        password: "",
      });
    } else {
      const defaultDeptId = departments[0]?.id || "";
      const matchingDesig = designations.find(
        (d) => d.isActive !== false && (!d.departmentId || d.departmentId === defaultDeptId)
      );
      const initialSalary = matchingDesig?.baseSalary != null ? String(matchingDesig.baseSalary) : "";
      lastAutoSalaryRef.current = initialSalary;

      form.reset({
        staffCode: "",
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        departmentId: defaultDeptId,
        designationId: matchingDesig?.id || "",
        employmentType: "Full-time",
        status: "Active",
        shift: normalizeShiftOption(matchingDesig?.defaultShift),
        salary: initialSalary,
        bonusAllowance: "0",
        deductions: "0",
        paymentMethod: "BankTransfer",
        bankName: "",
        bankAccountNumber: "",
        bankRoutingOrBranch: "",
        nationalId: "",
        taxId: "",
        hireDate: new Date().toISOString().split("T")[0],
        emergencyContact: "",
        emergencyPhone: "",
        address: "",
        notes: "",
        createUserAccount: true,
        unlinkUser: false,
        role: resolveSafeRole(matchingDesig?.defaultRole),
        password: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff, open, departments, designations]);

  const filteredDesignations = designations.filter((d) => {
    const isAllowedActive = d.isActive !== false || d.id === staff?.designationId;
    if (!isAllowedActive) return false;
    if (!watchedDeptId) return true;
    return !d.departmentId || d.departmentId === watchedDeptId;
  });

  const handleDepartmentChange = (nextDeptId: string) => {
    form.setValue("departmentId", nextDeptId, { shouldDirty: true });
    const currentDesigId = form.getValues("designationId");
    const currentMatches = currentDesigId
      ? designations.some(
          (d) =>
            d.id === currentDesigId &&
            (!nextDeptId || !d.departmentId || d.departmentId === nextDeptId)
        )
      : false;

    if (!currentMatches) {
      const nextMatch = designations.find(
        (d) => d.isActive !== false && (!nextDeptId || !d.departmentId || d.departmentId === nextDeptId)
      );
      const nextId = isEdit ? "" : (nextMatch?.id || "");
      form.setValue("designationId", nextId, { shouldDirty: true });

      if (!isEdit && nextMatch) {
        if (nextMatch.baseSalary != null) {
          const val = String(nextMatch.baseSalary);
          form.setValue("salary", val);
          lastAutoSalaryRef.current = val;
        }
        if (nextMatch.defaultShift) {
          form.setValue("shift", normalizeShiftOption(nextMatch.defaultShift));
        }
        form.setValue("role", resolveSafeRole(nextMatch.defaultRole));
      }
    }
  };

  const handleDesignationChange = (nextDesigId: string) => {
    form.setValue("designationId", nextDesigId, { shouldDirty: true });
    const dg = designations.find((d) => d.id === nextDesigId);
    if (!dg) return;

    if (!form.getValues("departmentId") && dg.departmentId) {
      form.setValue("departmentId", dg.departmentId);
    }

    const currSalary = form.getValues("salary");
    if (dg.baseSalary != null && (!currSalary || currSalary === lastAutoSalaryRef.current)) {
      const nextSalary = String(dg.baseSalary);
      form.setValue("salary", nextSalary);
      lastAutoSalaryRef.current = nextSalary;
    }

    if (!isEdit) {
      if (dg.defaultShift) {
        form.setValue("shift", normalizeShiftOption(dg.defaultShift));
      }
      form.setValue("role", resolveSafeRole(dg.defaultRole));
    }
  };

  const departmentOptions = [
    { value: "", label: "Select Department..." },
    ...departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
  ];

  const designationOptions = [
    { value: "", label: filteredDesignations.length > 0 ? "Select Designation..." : "No designations in this department" },
    ...filteredDesignations.map((dg) => ({
      value: dg.id,
      label: `${dg.title}${dg.level ? ` (${dg.level})` : ""}`,
    })),
  ];

  const handleSubmit = async (values: StaffFormValues) => {
    if (!values.firstName.trim() || !values.lastName.trim() || !values.email.trim() || !values.phone.trim()) {
      toast.error("Please fill in all required fields (First name, Last name, Email, Phone).");
      return;
    }

    try {
      const shouldProvideRole = values.createUserAccount && !values.unlinkUser;
      const payload = {
        staffCode: values.staffCode.trim() || undefined,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        departmentId: values.departmentId || undefined,
        designationId: values.designationId || undefined,
        employmentType: values.employmentType,
        status: values.status,
        shift: values.shift,
        salary: values.salary ? parseFloat(values.salary) : undefined,
        bonusAllowance: values.bonusAllowance ? parseFloat(values.bonusAllowance) : 0,
        deductions: values.deductions ? parseFloat(values.deductions) : 0,
        paymentMethod: values.paymentMethod,
        bankName: values.bankName.trim() || undefined,
        bankAccountNumber: values.bankAccountNumber.trim() || undefined,
        bankRoutingOrBranch: values.bankRoutingOrBranch.trim() || undefined,
        nationalId: values.nationalId.trim() || undefined,
        taxId: values.taxId.trim() || undefined,
        hireDate: values.hireDate ? new Date(values.hireDate).toISOString() : undefined,
        emergencyContact: values.emergencyContact.trim() || undefined,
        emergencyPhone: values.emergencyPhone.trim() || undefined,
        address: values.address.trim() || undefined,
        notes: values.notes.trim() || undefined,
        createUserAccount: values.createUserAccount,
        unlinkUser: isEdit ? values.unlinkUser : false,
        role: shouldProvideRole ? values.role : undefined,
        password: values.createUserAccount && values.password.trim() ? values.password.trim() : undefined,
      };

      if (isEdit && staff) {
        const res = await updateStaff(staff.id, payload);
        toast.success(`Staff member ${values.firstName} ${values.lastName} updated successfully.`);
        if (res.temporaryPassword) {
          toast.info(`Portal account created. Temporary password: ${res.temporaryPassword}`, { duration: 12000 });
        }
      } else {
        const res = await createStaff(payload);
        toast.success(`Staff member created (${res.staffCode}).`);
        if (res.temporaryPassword) {
          toast.info(`Portal login created. Temporary password: ${res.temporaryPassword}`, { duration: 12000 });
        }
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save staff record.");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !form.formState.isSubmitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-2xl p-6 gap-0">
        <div className="flex items-center gap-3 pb-4 border-b border-border pr-8">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {isEdit ? `Edit Staff Member (${staff?.staffCode})` : "Add New Staff Member"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {isEdit
                ? "Update employee profile, department, designation, portal role, and shift details."
                : "Register an employee, assign department & designation, and sync their PMS portal account."}
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-5 space-y-5">
          {/* Personal Info */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Personal Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Staff Code (Optional)</label>
                <Input
                  placeholder="Auto-generated (e.g. STF-1014)"
                  {...form.register("staffCode")}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">First Name *</label>
                <Input
                  required
                  placeholder="e.g. Liam"
                  {...form.register("firstName", { required: true })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Last Name *</label>
                <Input
                  required
                  placeholder="e.g. Chowdhury"
                  {...form.register("lastName", { required: true })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Work Email *</label>
                <Input
                  required
                  type="email"
                  placeholder="name@velora.com"
                  {...form.register("email", { required: true })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Phone Number *</label>
                <Input
                  required
                  placeholder="+880 1700-000000"
                  {...form.register("phone", { required: true })}
                />
              </div>
            </div>
          </div>

          {/* Department & Position */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Organization &amp; Position
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Department</label>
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

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Designation / Title</label>
                <Controller
                  control={form.control}
                  name="designationId"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={handleDesignationChange}
                      options={designationOptions}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
                {filteredDesignations.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    No active designations belong to this department yet. Create one under Staff &rarr; Designations.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Employment Type</label>
                <Controller
                  control={form.control}
                  name="employmentType"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={EMPLOYMENT_TYPE_OPTIONS}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Employment Status</label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={EMPLOYMENT_STATUS_OPTIONS}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Shift Schedule</label>
                <Controller
                  control={form.control}
                  name="shift"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={SHIFT_OPTIONS}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Base Salary (BDT)</label>
                <Input
                  type="number"
                  placeholder="e.g. 45000"
                  {...form.register("salary")}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Bonus Allowance (BDT)</label>
                <Input
                  type="number"
                  placeholder="0"
                  {...form.register("bonusAllowance")}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Monthly Deductions</label>
                <Input
                  type="number"
                  placeholder="0"
                  {...form.register("deductions")}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Hire Date</label>
                <Controller
                  control={form.control}
                  name="hireDate"
                  render={({ field }) => (
                    <IsoDatePicker
                      value={field.value}
                      onChange={field.onChange}
                      buttonClassName="h-9 rounded-md px-3 text-sm border border-input bg-background"
                    />
                  )}
                />
              </div>
            </div>
          </div>

          {/* Payroll, Banking & Portal Credentials */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Payroll, Banking &amp; Portal Account Sync
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Salary Payment Method</label>
                <Controller
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={PAYMENT_METHOD_OPTIONS}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Bank / Wallet Name</label>
                <Input
                  placeholder="e.g. BRAC Bank / bKash"
                  {...form.register("bankName")}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Account / Wallet Number</label>
                <Input
                  placeholder="Account # or Phone"
                  {...form.register("bankAccountNumber")}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Branch / Routing No.</label>
                <Input
                  placeholder="e.g. Savar Branch"
                  {...form.register("bankRoutingOrBranch")}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">National ID / Passport</label>
                <Input
                  placeholder="NID number"
                  {...form.register("nationalId")}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">TIN / Tax ID</label>
                <Input
                  placeholder="Tax ID"
                  {...form.register("taxId")}
                />
              </div>
            </div>

            {/* Portal Login & Role Sync Panel */}
            <div className="mt-4 p-3.5 rounded-xl bg-muted/40 border border-border space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Controller
                    control={form.control}
                    name="createUserAccount"
                    render={({ field }) => (
                      <Checkbox
                        id="staff-portal-sync"
                        checked={Boolean(field.value)}
                        disabled={Boolean(isEdit && staff?.userId)}
                        onCheckedChange={(checked) => {
                          field.onChange(Boolean(checked));
                          if (checked) form.setValue("unlinkUser", false);
                        }}
                      />
                    )}
                  />
                  <label htmlFor="staff-portal-sync" className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer">
                    <Link2 className="w-3.5 h-3.5 text-primary" />
                    {isEdit && staff?.userId
                      ? `Linked Portal Login: ${staff.userEmail}`
                      : "Provision PMS Portal Login Account"}
                  </label>
                </div>

                {isEdit && staff?.userId && !staff.isProtectedSuperAdmin && (
                  <div className="flex items-center gap-2">
                    <Controller
                      control={form.control}
                      name="unlinkUser"
                      render={({ field }) => (
                        <Checkbox
                          id="staff-unlink-user"
                          checked={Boolean(field.value)}
                          onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                        />
                      )}
                    />
                    <label htmlFor="staff-unlink-user" className="text-[11px] font-medium text-rose-600 cursor-pointer">
                      Unlink user account
                    </label>
                  </div>
                )}
              </div>

              {watchedCreateUser && !watchedUnlinkUser && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">Portal Access Role</label>
                    <Controller
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <AppSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          options={roleOptions}
                          disabled={Boolean(staff?.isProtectedSuperAdmin)}
                          className="h-9 rounded-md px-3 text-sm"
                        />
                      )}
                    />
                  </div>
                  {(!isEdit || !staff?.userId) && (
                    <div>
                      <label className="text-xs font-medium text-foreground mb-1 block">Initial Password (Optional)</label>
                      <Input
                        type="password"
                        placeholder="Auto-generates temp password if blank"
                        {...form.register("password")}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Emergency & Address */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Emergency Contact &amp; Address
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Emergency Contact Name &amp; Relation</label>
                <Input
                  placeholder="e.g. Nasrin (Spouse)"
                  {...form.register("emergencyContact")}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Emergency Phone Number</label>
                <Input
                  placeholder="+880 1700-000000"
                  {...form.register("emergencyPhone")}
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-medium text-foreground mb-1 block">Residential Address</label>
              <Input
                placeholder="House, Road, Area, City"
                {...form.register("address")}
              />
            </div>

            <div className="mt-3">
              <label className="text-xs font-medium text-foreground mb-1 block">Internal HR Notes</label>
              <Textarea
                rows={2}
                placeholder="Certifications, performance notes, background check verification..."
                {...form.register("notes")}
              />
            </div>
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
                  Save Changes
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Create Staff Member
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
