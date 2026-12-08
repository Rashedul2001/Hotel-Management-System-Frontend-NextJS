"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Banknote, HandCoins, RefreshCw, TrendingDown, TrendingUp, Users, Wallet } from "lucide-react";
import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";
import { getFinanceSummary, type FinanceSummaryDto } from "@/lib/finance-api";
import { FinanceLedgerView } from "@/components/pms/finance/finance-ledger-view";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function FinanceDashboardPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER]}>
      <FinanceDashboardContent />
    </RoleGuard>
  );
}

function FinanceDashboardContent() {
  const [summary, setSummary] = useState<FinanceSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true);
      setSummary(await getFinanceSummary());
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load finance summary");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <Wallet className="h-4 w-4" /> Financial Control Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Finance Management Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Monitor hotel income vs operating expenses, review department fund requests, and manage employee payroll.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadSummary} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Link href="/pms/finance/fund-requests">
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5">
              <HandCoins className="w-3.5 h-3.5" /> Fund Requests ({summary?.pendingFundRequestsCount ?? 0})
            </Button>
          </Link>
          <Link href="/pms/finance/payroll">
            <Button size="sm" className="rounded-xl gap-1.5">
              <Users className="w-3.5 h-3.5" /> Run Payroll
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Total Income</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatBDT(summary?.totalIncome || 0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground flex items-center gap-1"><TrendingDown className="w-3.5 h-3.5 text-rose-500" /> Total Expenses</span>
          <p className="text-2xl font-black text-rose-600 mt-1">{formatBDT(summary?.totalExpenses || 0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground flex items-center gap-1"><Banknote className="w-3.5 h-3.5 text-primary" /> Net Cash Position</span>
          <p className={`text-2xl font-black mt-1 ${(summary?.netProfit || 0) >= 0 ? "text-foreground" : "text-rose-600"}`}>
            {formatBDT(summary?.netProfit || 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Payroll Disbursed ({summary?.currentPeriod})</span>
          <p className="text-2xl font-black text-blue-600 mt-1">{formatBDT(summary?.payrollPaidThisMonth || 0)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Income Breakdown</h3>
          {summary?.incomeByCategory?.length ? (
            summary.incomeByCategory.map((c) => (
              <div key={c.category} className="flex justify-between text-xs border-b border-border/50 pb-2">
                <span className="font-medium">{c.category} ({c.count})</span>
                <span className="font-bold text-emerald-600">{formatBDT(c.amount)}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">No income transactions recorded yet.</p>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Expense Breakdown</h3>
          {summary?.expenseByCategory?.length ? (
            summary.expenseByCategory.map((c) => (
              <div key={c.category} className="flex justify-between text-xs border-b border-border/50 pb-2">
                <span className="font-medium">{c.category} ({c.count})</span>
                <span className="font-bold text-rose-600">{formatBDT(c.amount)}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">No expenses recorded yet.</p>
          )}
        </div>
      </div>

      <FinanceLedgerView showHeader={false} />
    </div>
  );
}
