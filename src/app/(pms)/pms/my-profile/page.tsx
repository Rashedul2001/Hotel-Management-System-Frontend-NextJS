"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  User,
  Building2,
  Award,
  Clock,
  Mail,
  Phone,
  ShieldCheck,
  Wallet,
  RefreshCw,
  Calendar,
  AlertCircle,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getMyStaffProfile,
  type MyStaffProfileResponse,
} from "@/lib/staff-api";
import { formatBDT } from "@/lib/dashboard-api";
import { useAuth } from "@/providers/AuthContext";
import { toast } from "sonner";

export default function MyProfilePage() {
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState<MyStaffProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getMyStaffProfile();
      setProfile(res);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load your HR profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadProfile(), 0);
    return () => window.clearTimeout(t);
  }, [loadProfile]);

  const staff = profile?.staff ?? null;
  const payslips = profile?.payslips ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <User className="w-7 h-7 text-primary" />
            My HR Profile & Payslips
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review your linked hotel department, designation, shift assignment, system roles, and payroll history.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadProfile()}
          disabled={loading}
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Portal Identity Card */}
      <div className="rounded-2xl bg-card border border-border shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary font-bold text-lg flex items-center justify-center shrink-0">
              {(authUser?.fullName || "U")
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0])
                .join("")
                .toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-foreground">
                  {staff?.fullName || authUser?.fullName || "Hotel Team Member"}
                </h2>
                {(staff?.staffCode || authUser?.staffCode) && (
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-muted border border-border text-foreground">
                    {staff?.staffCode || authUser?.staffCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                {authUser?.email || staff?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(authUser?.roles ?? []).map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {role}
              </span>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-card border border-border p-12 text-center text-muted-foreground">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
          Loading your employee profile...
        </div>
      ) : !profile?.linked || !staff ? (
        <div className="rounded-2xl bg-card border border-border p-8 flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-base">
              HR Employee Record Not Yet Linked
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Your portal login account is active, but it has not been linked to a staff employment record yet. Please ask an Administrator or HR Manager to link your account under Staff Directory or User Management.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Employment Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-primary" />
                Department
              </span>
              <p className="mt-2 text-base font-bold text-foreground">
                {staff.departmentName || "Unassigned"}
                {staff.departmentCode ? ` (${staff.departmentCode})` : ""}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Scope: {staff.departmentScope || "General"}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-primary" />
                Designation
              </span>
              <p className="mt-2 text-base font-bold text-foreground">
                {staff.designationTitle || "Staff"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {staff.designationLevel || staff.employmentType}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Shift & Tenure
              </span>
              <p className="mt-2 text-base font-bold text-foreground">
                {staff.shift || "General"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Hired {new Date(staff.hireDate).toLocaleDateString()}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                Employment Status
              </span>
              <p className="mt-2 text-base font-bold text-foreground">{staff.status}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {staff.employmentType}
              </p>
            </div>
          </div>

          {/* Contact, Emergency & Compensation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-card border border-border shadow-sm p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary" />
                Contact & Emergency Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground block">Phone</span>
                  <span className="font-semibold text-foreground">{staff.phone || "—"}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Residential Address</span>
                  <span className="font-semibold text-foreground">{staff.address || "Not provided"}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Emergency Contact</span>
                  <span className="font-semibold text-foreground">
                    {staff.emergencyContact || "Not provided"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Emergency Phone</span>
                  <span className="font-semibold text-foreground">{staff.emergencyPhone || "—"}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-card border border-border shadow-sm p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" />
                Salary Structure
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground block">Base Salary</span>
                  <span className="font-bold text-foreground">
                    {staff.salary ? formatBDT(staff.salary) : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Allowances</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatBDT(staff.bonusAllowance ?? 0)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Deductions</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {formatBDT(staff.deductions ?? 0)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Net Monthly</span>
                  <span className="font-bold text-primary">
                    {formatBDT(staff.netSalary ?? staff.salary ?? 0)}
                  </span>
                </div>
              </div>
              {staff.paymentMethod && (
                <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                  Payment Method: <span className="font-medium text-foreground">{staff.paymentMethod}</span>
                  {staff.bankName ? ` • ${staff.bankName}` : ""}
                </p>
              )}
            </div>
          </div>

          {/* Recent Payslips */}
          <div className="rounded-2xl bg-card border border-border shadow-sm overflow-hidden">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Wallet className="w-5 h-5 text-primary" />
                Recent Payslips ({payslips.length})
              </h3>
            </div>

            {payslips.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No payroll disbursements have been recorded for your account yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                    <tr>
                      <th className="px-5 py-3">Pay Period</th>
                      <th className="px-4 py-3">Base</th>
                      <th className="px-4 py-3">Bonus</th>
                      <th className="px-4 py-3">Deductions</th>
                      <th className="px-4 py-3">Net Paid</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Paid Date</th>
                      <th className="px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {payslips.map((ps) => (
                      <tr key={ps.id} className="hover:bg-muted/30">
                        <td className="px-5 py-3 font-semibold text-foreground">{ps.payPeriod}</td>
                        <td className="px-4 py-3">{formatBDT(ps.baseSalary)}</td>
                        <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">
                          {formatBDT(ps.bonus)}
                        </td>
                        <td className="px-4 py-3 text-rose-600 dark:text-rose-400">
                          {formatBDT(ps.deductions)}
                        </td>
                        <td className="px-4 py-3 font-bold text-foreground">
                          {formatBDT(ps.netAmount)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{ps.paymentMethod}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {new Date(ps.paidAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            {ps.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
