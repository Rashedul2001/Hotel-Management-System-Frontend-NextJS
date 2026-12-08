"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Loader2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { resetUserPassword, type ManagedUser } from "@/lib/users-roles-api";
import { toast } from "sonner";

interface ResetPasswordModalProps {
  open: boolean;
  onClose: () => void;
  user?: ManagedUser | null;
}

type ResetPasswordValues = {
  newPassword: string;
  confirmPassword: string;
};

export function ResetPasswordModal({ open, onClose, user }: ResetPasswordModalProps) {
  const form = useForm<ResetPasswordValues>({
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({ newPassword: "", confirmPassword: "" });
    }
  }, [open, form]);

  const handleSubmit = async (values: ResetPasswordValues) => {
    if (!user) return;
    if (!values.newPassword || values.newPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (values.newPassword !== values.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    try {
      await resetUserPassword(user.id, values.newPassword);
      toast.success(`Password for '${user.fullName}' reset successfully.`);
      form.reset({ newPassword: "", confirmPassword: "" });
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reset password.");
    }
  };

  return (
    <Dialog
      open={Boolean(open && user)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !form.formState.isSubmitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-sm rounded-2xl bg-card border border-border shadow-2xl p-6 gap-0">
        {user && (
          <>
            <div className="flex items-center gap-3 pb-4 border-b border-border pr-8">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-semibold text-foreground">Reset Password</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground truncate max-w-[200px]">
                  {user.fullName} ({user.email})
                </DialogDescription>
              </div>
            </div>

            <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">New Password *</label>
                <Input
                  required
                  type="password"
                  placeholder="Min. 6 characters"
                  {...form.register("newPassword", { required: true })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Confirm Password *</label>
                <Input
                  required
                  type="password"
                  placeholder="Repeat new password"
                  {...form.register("confirmPassword", { required: true })}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <Button type="button" variant="outline" onClick={onClose} disabled={form.formState.isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting} className="gap-2">
                  {form.formState.isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  Set Password
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
