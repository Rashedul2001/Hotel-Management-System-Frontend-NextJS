"use client";

import React, { useState, useEffect } from "react";
import { Loader2, ShieldCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { assignUserRoles, type ManagedUser, type RoleItem } from "@/lib/users-roles-api";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { toast } from "sonner";

interface AssignRolesModalProps {
  open: boolean;
  onClose: () => void;
  user?: ManagedUser | null;
  roles: RoleItem[];
  onSuccess: () => void;
}

export function AssignRolesModal({
  open,
  onClose,
  user,
  roles,
  onSuccess,
}: AssignRolesModalProps) {
  const { user: currentUser } = useAuth();
  const callerIsSuperAdmin = currentUser?.roles?.includes(ROLES.SUPER_ADMIN) ?? false;
  const assignableRoles = callerIsSuperAdmin
    ? roles
    : roles.filter((r) => r.name !== ROLES.SUPER_ADMIN);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (user) {
        setSelectedRoles(user.roles || []);
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [user, open]);

  const toggleRole = (roleName: string) => {
    if (selectedRoles.includes(roleName)) {
      setSelectedRoles(selectedRoles.filter((r) => r !== roleName));
    } else if (roleName === ROLES.GUEST) {
      setSelectedRoles([ROLES.GUEST]);
    } else {
      setSelectedRoles([...selectedRoles.filter((r) => r !== ROLES.GUEST), roleName]);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    if (selectedRoles.length === 0) {
      toast.error("Please assign at least one system role.");
      return;
    }
    try {
      setSaving(true);
      await assignUserRoles(user.id, selectedRoles);
      toast.success(`Roles for '${user.fullName}' updated.`);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update roles.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open && user)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !saving) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md rounded-2xl bg-card border border-border shadow-2xl p-6 gap-0">
        {user && (
          <>
            <div className="flex items-center gap-3 pb-4 border-b border-border pr-8">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-semibold text-foreground">Assign System Roles</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground truncate max-w-[260px]">
                  {user.fullName} ({user.email})
                </DialogDescription>
              </div>
            </div>

            <div className="mt-4 space-y-2 max-h-[60vh] overflow-y-auto">
              {assignableRoles.map((r) => {
                const isAssigned = selectedRoles.includes(r.name);
                return (
                  <div
                    key={r.id}
                    onClick={() => toggleRole(r.name)}
                    className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isAssigned
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border hover:bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <div className="pr-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{r.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted font-medium text-muted-foreground">
                          System Role
                        </span>
                      </div>
                      {r.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {r.description}
                        </p>
                      )}
                      {r.scopeSummary && (
                        <span className="text-[11px] text-primary/80 font-medium mt-1 inline-block">
                          {r.scopeSummary}
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isAssigned
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {isAssigned && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving || selectedRoles.length === 0} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                Save Role Assignments
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
