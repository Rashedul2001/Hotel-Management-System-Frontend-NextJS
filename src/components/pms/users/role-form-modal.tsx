"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Loader2, ShieldPlus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createRole,
  updateRole,
  type RoleItem,
} from "@/lib/users-roles-api";
import { toast } from "sonner";

interface RoleFormModalProps {
  open: boolean;
  onClose: () => void;
  role?: RoleItem | null;
  onSuccess: () => void;
}

type RoleFormValues = {
  name: string;
  description: string;
};

export function RoleFormModal({
  open,
  onClose,
  role,
  onSuccess,
}: RoleFormModalProps) {
  const isEdit = Boolean(role);

  const form = useForm<RoleFormValues>({
    defaultValues: {
      name: "",
      description: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (role) {
      form.reset({
        name: role.name || "",
        description: role.description || "",
      });
    } else {
      form.reset({
        name: "",
        description: "",
      });
    }
  }, [role, open, form]);

  const handleSubmit = async (values: RoleFormValues) => {
    if (!values.name.trim()) {
      toast.error("Role Name is required.");
      return;
    }

    try {
      if (isEdit && role) {
        await updateRole(role.id, {
          name: values.name.trim(),
          description: values.description.trim() || undefined,
        });
        toast.success(`Role '${values.name}' updated successfully.`);
      } else {
        await createRole({
          name: values.name.trim(),
          description: values.description.trim() || undefined,
        });
        toast.success(`Role '${values.name}' created successfully.`);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save role.");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !form.formState.isSubmitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md rounded-2xl bg-card border border-border shadow-2xl p-6 gap-0">
        <div className="flex items-center gap-3 pb-4 border-b border-border pr-8">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <ShieldPlus className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {isEdit ? `Edit Role: ${role?.name}` : "Create Custom Role"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Define a custom role for Hotel Velora staff access.
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground mb-1 block">Role Name *</label>
            <Input
              required
              disabled={isEdit && role?.isSystem}
              placeholder="e.g. ConciergeManager"
              {...form.register("name", { required: true })}
            />
            {isEdit && role?.isSystem && (
              <p className="text-[11px] text-amber-500 mt-1">
                System core roles cannot be renamed.
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-foreground mb-1 block">Role Description</label>
            <Textarea
              rows={3}
              placeholder="Explain the purpose, team, and privilege tier for this role..."
              {...form.register("description")}
            />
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
                  {isEdit ? "Save Role" : "Create Role"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
