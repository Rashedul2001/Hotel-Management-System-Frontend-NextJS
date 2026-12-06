"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Shield,
  RefreshCw,
  Users,
  ArrowRight,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getRoles, type RoleItem } from "@/lib/users-roles-api";
import { toast } from "sonner";

export default function RoleManagementPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getRoles();
      setRoles(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load roles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadRoles(), 0);
    return () => window.clearTimeout(t);
  }, [loadRoles]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Shield className="w-7 h-7 text-primary" />
            System Roles & Permissions
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Hotel Velora enforces a strict 8-role RBAC model paired with departmental operational scopes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void loadRoles()} disabled={loading} className="gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Fixed Roles Policy Banner */}
      <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0 mt-0.5">
          <Lock className="w-4 h-4" />
        </div>
        <div className="text-xs text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground text-sm">
            Fixed Security Architecture ({roles.length || 8} Core Roles Only)
          </p>
          <p>
            Custom role creation and deletion are disabled by policy. Every account uses one of the fixed system roles (
            <span className="font-medium text-foreground">
              SuperAdmin, Admin, FinanceManager, FrontDeskManager, HotelServiceManager, RestaurantManager, Staff, Guest
            </span>
            ), while operational module access for Staff and managers is resolved from their linked Department scope.
          </p>
        </div>
      </div>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-muted-foreground">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
            Loading security roles...
          </div>
        ) : (
          roles.map((role) => (
            <div
              key={role.id}
              className="rounded-2xl bg-card border border-border shadow-sm p-5 hover:border-primary/40 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground text-base">{role.name}</h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20">
                          <Lock className="w-2.5 h-2.5" />
                          System Fixed
                        </span>
                        {role.scopeSummary && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                            {role.scopeSummary}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                  {role.description || "Core system access role."}
                </p>

                {/* Capabilities */}
                {role.capabilities && role.capabilities.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                      Key Capabilities
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-muted/60 text-foreground border border-border/80"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Metrics */}
                <div className="mt-4 pt-3 border-t border-border grid grid-cols-2 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-muted/40">
                    <span className="text-xs text-muted-foreground block">Assigned Users</span>
                    <span className="text-base font-bold text-foreground">{role.usersCount}</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-muted/40">
                    <span className="text-xs text-muted-foreground block">Enforcement</span>
                    <span className="text-xs font-semibold text-primary">Fixed RBAC + Dept</span>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="mt-5 pt-3 border-t border-border flex items-center justify-between">
                <Link
                  href={`/pms/users?role=${encodeURIComponent(role.name)}`}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  Manage Users ({role.usersCount}) <ArrowRight className="w-3 h-3" />
                </Link>

                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Read-only
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
