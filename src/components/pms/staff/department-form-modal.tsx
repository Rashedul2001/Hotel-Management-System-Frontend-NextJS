"use client";

import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { Loader2, Building2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createDepartment,
  updateDepartment,
  type Department,
  type StaffMember,
} from "@/lib/staff-api";
import { DEPARTMENT_SCOPE_OPTIONS } from "@/lib/roles";
import { toast } from "sonner";

interface DepartmentFormModalProps {
  open: boolean;
  onClose: () => void;
  department?: Department | null;
  staffList?: StaffMember[];
  onSuccess: () => void;
}

type DepartmentFormValues = {
  name: string;
  code: string;
  scopeKey: string;
  description: string;
  headStaffId: string;
  headOfDepartment: string;
  email: string;
  phone: string;
  location: string;
  budget: string;
  isActive: boolean;
};

export function DepartmentFormModal({
  open,
  onClose,
  department,
  staffList = [],
  onSuccess,
}: DepartmentFormModalProps) {
  const isEdit = Boolean(department);

  const form = useForm<DepartmentFormValues>({
    defaultValues: {
      name: "",
      code: "",
      scopeKey: "General",
      description: "",
      headStaffId: "",
      headOfDepartment: "",
      email: "",
      phone: "",
      location: "",
      budget: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (department) {
      form.reset({
        name: department.name || "",
        code: department.code || "",
        scopeKey: department.scopeKey || "General",
        description: department.description || "",
        headStaffId: department.headStaffId || "",
        headOfDepartment: department.headOfDepartment || "",
        email: department.email || "",
        phone: department.phone || "",
        location: department.location || "",
        budget: department.budget !== undefined && department.budget !== null ? String(department.budget) : "",
        isActive: department.isActive,
      });
    } else {
      form.reset({
        name: "",
        code: "",
        scopeKey: "General",
        description: "",
        headStaffId: "",
        headOfDepartment: "",
        email: "",
        phone: "",
        location: "",
        budget: "",
        isActive: true,
      });
    }
  }, [department, open, form]);

  const sortedStaff = [...staffList].sort((a, b) => {
    const aInDept = department?.id && a.departmentId === department.id ? 0 : 1;
    const bInDept = department?.id && b.departmentId === department.id ? 0 : 1;
    if (aInDept !== bInDept) return aInDept - bInDept;
    return a.fullName.localeCompare(b.fullName);
  });

  const headStaffOptions = [
    { value: "", label: "Unassigned / Enter custom name below" },
    ...sortedStaff.map((s) => ({
      value: s.id,
      label: `${s.fullName} (${s.staffCode}${s.departmentCode ? ` • ${s.departmentCode}` : ""}${s.designationTitle ? ` - ${s.designationTitle}` : ""})`,
    })),
  ];

  const handleHeadStaffChange = (staffId: string) => {
    form.setValue("headStaffId", staffId);
    if (staffId) {
      const match = staffList.find((s) => s.id === staffId);
      if (match) {
        form.setValue("headOfDepartment", match.fullName);
      }
    }
  };

  const handleSubmit = async (values: DepartmentFormValues) => {
    if (!values.name.trim() || !values.code.trim()) {
      toast.error("Department Name and Code are required.");
      return;
    }

    const payload = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      scopeKey: values.scopeKey || "General",
      description: values.description.trim() || undefined,
      headStaffId: values.headStaffId || undefined,
      headOfDepartment: values.headOfDepartment.trim() || undefined,
      email: values.email.trim() || undefined,
      phone: values.phone.trim() || undefined,
      location: values.location.trim() || undefined,
      budget: values.budget ? parseFloat(values.budget) : undefined,
      isActive: values.isActive,
    };

    try {
      if (isEdit && department) {
        await updateDepartment(department.id, payload);
        toast.success(`Department '${values.name}' updated successfully.`);
      } else {
        await createDepartment(payload);
        toast.success(`Department '${values.name}' created successfully.`);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save department.");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !form.formState.isSubmitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-2xl p-6 gap-0">
        <div className="flex items-center gap-3 pb-4 border-b border-border pr-8">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {isEdit ? `Edit Department (${department?.code})` : "Create New Department"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Configure operational department info, access scope, leadership, and budget allocation.
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-medium text-foreground mb-1 block">Department Name *</label>
              <Input
                required
                placeholder="e.g. Front Desk"
                {...form.register("name", { required: true })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Code *</label>
              <Controller
                control={form.control}
                name="code"
                render={({ field }) => (
                  <Input
                    required
                    placeholder="e.g. FDO"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                  />
                )}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-foreground mb-1 block">Operational Access Scope *</label>
            <Controller
              control={form.control}
              name="scopeKey"
              render={({ field }) => (
                <AppSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[...DEPARTMENT_SCOPE_OPTIONS]}
                  className="h-9 rounded-md px-3 text-sm"
                />
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Department Head (Linked Staff)</label>
              <Controller
                control={form.control}
                name="headStaffId"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={handleHeadStaffChange}
                    options={headStaffOptions}
                    className="h-9 rounded-md px-3 text-sm"
                  />
                )}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Display Head Name</label>
              <Input
                placeholder="e.g. Eleanor Vance"
                {...form.register("headOfDepartment")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Department Email</label>
              <Input
                type="email"
                placeholder="frontdesk@velora.com"
                {...form.register("email")}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Phone / Extension</label>
              <Input
                placeholder="+880 1711-000101"
                {...form.register("phone")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Physical Location / Office</label>
              <Input
                placeholder="e.g. Ground Floor, Lobby West"
                {...form.register("location")}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Monthly Budget (BDT)</label>
              <Input
                type="number"
                placeholder="e.g. 850000"
                {...form.register("budget")}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-foreground mb-1 block">Description &amp; Scope</label>
            <Textarea
              rows={2}
              placeholder="Brief description of department duties and responsibilities..."
              {...form.register("description")}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Checkbox
                  id="dept-active"
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              )}
            />
            <label htmlFor="dept-active" className="text-xs font-medium text-foreground cursor-pointer">
              Department is active and currently operational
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
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {isEdit ? "Save Department" : "Create Department"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
