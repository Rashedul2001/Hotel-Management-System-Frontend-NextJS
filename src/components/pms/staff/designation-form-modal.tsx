"use client";

import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { Loader2, Award, Save } from "lucide-react";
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
  createDesignation,
  updateDesignation,
  type Designation,
  type Department,
} from "@/lib/staff-api";
import { PMS_STAFF_ROLE_OPTIONS, ROLES } from "@/lib/roles";
import { useAuth } from "@/providers/AuthContext";
import { toast } from "sonner";

interface DesignationFormModalProps {
  open: boolean;
  onClose: () => void;
  designation?: Designation | null;
  departments: Department[];
  onSuccess: () => void;
}

type DesignationFormValues = {
  title: string;
  departmentId: string;
  level: string;
  defaultRole: string;
  defaultShift: string;
  isActive: boolean;
  description: string;
  baseSalary: string;
};

const HIERARCHY_LEVEL_OPTIONS = [
  { value: "Executive", label: "Executive" },
  { value: "Management", label: "Management" },
  { value: "Senior", label: "Senior" },
  { value: "Mid-Level", label: "Mid-Level" },
  { value: "Junior", label: "Junior" },
  { value: "Entry", label: "Entry" },
];

const DEFAULT_SHIFT_OPTIONS = [
  { value: "", label: "Flexible / Select per employee" },
  { value: "Morning (7:00 AM - 3:30 PM)", label: "Morning (7:00 AM - 3:30 PM)" },
  { value: "Evening (3:00 PM - 11:30 PM)", label: "Evening (3:00 PM - 11:30 PM)" },
  { value: "Night (11:00 PM - 7:30 AM)", label: "Night (11:00 PM - 7:30 AM)" },
  { value: "General (9:00 AM - 6:00 PM)", label: "General (9:00 AM - 6:00 PM)" },
];

export function DesignationFormModal({
  open,
  onClose,
  designation,
  departments,
  onSuccess,
}: DesignationFormModalProps) {
  const isEdit = Boolean(designation);
  const { user: currentUser } = useAuth();
  const callerIsSuperAdmin = currentUser?.roles?.includes(ROLES.SUPER_ADMIN) ?? false;

  const roleOptions = callerIsSuperAdmin
    ? [...PMS_STAFF_ROLE_OPTIONS, { value: ROLES.SUPER_ADMIN, label: "SuperAdmin" }]
    : [...PMS_STAFF_ROLE_OPTIONS];

  const form = useForm<DesignationFormValues>({
    defaultValues: {
      title: "",
      departmentId: "",
      level: "Mid-Level",
      defaultRole: ROLES.STAFF,
      defaultShift: "",
      isActive: true,
      description: "",
      baseSalary: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (designation) {
      form.reset({
        title: designation.title || "",
        departmentId: designation.departmentId || "",
        level: designation.level || "Mid-Level",
        defaultRole: designation.defaultRole || ROLES.STAFF,
        defaultShift: designation.defaultShift || "",
        isActive: designation.isActive ?? true,
        description: designation.description || "",
        baseSalary: designation.baseSalary !== undefined && designation.baseSalary !== null
          ? String(designation.baseSalary)
          : "",
      });
    } else {
      form.reset({
        title: "",
        departmentId: departments[0]?.id || "",
        level: "Mid-Level",
        defaultRole: ROLES.STAFF,
        defaultShift: "",
        isActive: true,
        description: "",
        baseSalary: "",
      });
    }
  }, [designation, open, departments, form]);

  const handleSubmit = async (values: DesignationFormValues) => {
    if (!values.title.trim()) {
      toast.error("Designation Title is required.");
      return;
    }

    try {
      const payload = {
        title: values.title.trim(),
        departmentId: values.departmentId || undefined,
        level: values.level,
        defaultRole: values.defaultRole || ROLES.STAFF,
        defaultShift: values.defaultShift || undefined,
        isActive: values.isActive,
        description: values.description.trim() || undefined,
        baseSalary: values.baseSalary ? parseFloat(values.baseSalary) : undefined,
      };

      if (isEdit && designation) {
        await updateDesignation(designation.id, payload);
        toast.success(`Designation '${values.title}' updated successfully.`);
      } else {
        await createDesignation(payload);
        toast.success(`Designation '${values.title}' created successfully.`);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save designation.");
    }
  };

  const departmentOptions = [
    { value: "", label: "Cross-department / General" },
    ...departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
  ];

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
            <Award className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {isEdit ? "Edit Job Designation" : "Add New Designation"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Define organizational title, hierarchy level, default portal role, shift, and base salary.
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground mb-1 block">Job Title *</label>
            <Input
              required
              placeholder="e.g. Senior Receptionist"
              {...form.register("title", { required: true })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Assigned Department</label>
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
              <label className="text-xs font-medium text-foreground mb-1 block">Default Portal Role</label>
              <Controller
                control={form.control}
                name="defaultRole"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={roleOptions}
                    className="h-9 rounded-md px-3 text-sm"
                  />
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Hierarchy Level</label>
              <Controller
                control={form.control}
                name="level"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={HIERARCHY_LEVEL_OPTIONS}
                    className="h-9 rounded-md px-3 text-sm"
                  />
                )}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Default Shift</label>
              <Controller
                control={form.control}
                name="defaultShift"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={DEFAULT_SHIFT_OPTIONS}
                    className="h-9 rounded-md px-3 text-sm"
                  />
                )}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground mb-1 block">Base Salary (BDT)</label>
              <Input
                type="number"
                placeholder="e.g. 45000"
                {...form.register("baseSalary")}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-foreground mb-1 block">Role Responsibilities</label>
            <Textarea
              rows={2}
              placeholder="Summary of daily responsibilities..."
              {...form.register("description")}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Checkbox
                  id="desig-active"
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              )}
            />
            <label htmlFor="desig-active" className="text-xs font-medium text-foreground cursor-pointer">
              Designation is active and selectable when hiring staff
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
                  {isEdit ? "Save Title" : "Create Title"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
