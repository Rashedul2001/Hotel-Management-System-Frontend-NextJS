"use client";

import React, { useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { Loader2, UserPlus, Save, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

const PORTAL_ROLE_OPTIONS = [
  { value: "Staff", label: "Staff (Department Employee)" },
  { value: "FrontDeskManager", label: "FrontDeskManager" },
  { value: "HotelServiceManager", label: "HotelServiceManager" },
  { value: "RestaurantManager", label: "RestaurantManager" },
  { value: "FinanceManager", label: "FinanceManager" },
  { value: "Admin", label: "Admin" },
];

function normalizeShiftOption(raw?: string | null): string {
  if (!raw) return "Morning (7:00 AM - 3:30 PM)";
  if (raw.includes("07:00") || raw.toLowerCase() === "morning") return "Morning (7:00 AM - 3:30 PM)";
  if (raw.toLowerCase() === "evening") return "Evening (3:00 PM - 11:30 PM)";
  if (raw.toLowerCase() === "night") return "Night (11:00 PM - 7:30 AM)";
  if (raw.toLowerCase() === "general") return "General (9:00 AM - 6:00 PM)";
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
      role: "Staff",
      password: "",
    },
  });

  const watchedDeptId = useWatch({ control: form.control, name: "departmentId" });

  useEffect(() => {
    if (!open) return;
    if (staff) {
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
        role: "Staff",
        password: "",
      });
    } else {
      form.reset({
        staffCode: "",
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        departmentId: departments[0]?.id || "",
        designationId: designations[0]?.id || "",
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
        role: "Staff",
        password: "",
      });
    }
  }, [staff, open, departments, designations, form]);

  const filteredDesignations = watchedDeptId
    ? designations.filter((d) => !d.departmentId || d.departmentId === watchedDeptId)
    : designations;

  const departmentOptions = [
    { value: "", label: "Select Department..." },
    ...departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
  ];

  const designationOptions = [
    { value: "", label: "Select Designation..." },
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
        ...(isEdit ? {} : { role: values.role, password: values.password.trim() || undefined }),
      };

      if (isEdit && staff) {
        await updateStaff(staff.id, payload);
        toast.success(`Staff member ${values.firstName} ${values.lastName} updated successfully.`);
      } else {
        const res = await createStaff(payload);
        toast.success(`Staff member created (${res.staffCode}).`);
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
              {isEdit ? "Update employee profile, role assignments, and shift details." : "Register an employee into the hotel staff directory."}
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

          {/* Department & Role */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Organization & Position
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
                      onValueChange={field.onChange}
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
                      onValueChange={field.onChange}
                      options={designationOptions}
                      className="h-9 rounded-md px-3 text-sm"
                    />
                  )}
                />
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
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
              {!isEdit && (
                <>
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">Portal Access Role</label>
                    <Controller
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <AppSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          options={PORTAL_ROLE_OPTIONS}
                          className="h-9 rounded-md px-3 text-sm"
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">Initial Password (Optional)</label>
                    <Input
                      type="password"
                      placeholder="Default: VeloraStaff@2026"
                      {...form.register("password")}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Emergency & Address */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Emergency Contact & Address
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Emergency Contact Name & Relation</label>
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
