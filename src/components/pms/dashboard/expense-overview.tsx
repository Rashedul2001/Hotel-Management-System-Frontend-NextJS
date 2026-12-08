"use client";

import React from "react";
import Link from "next/link";
import {
  Banknote,
  CalendarRange,
  ExternalLink,
  Layers,
  Users,
} from "lucide-react";
import { ExpenseChart } from "./expense-chart";
import { formatBDT } from "@/lib/dashboard-api";
import type { FinancialOverview } from "@/types/dashboard";

interface ExpenseOverviewProps {
  financials: FinancialOverview | null;
  canViewFinancials: boolean;
}

export function ExpenseOverview({
  financials,
  canViewFinancials,
}: ExpenseOverviewProps) {
  if (!canViewFinancials || !financials || !financials.canAccess) {
    return null;
  }

  const periodLabel = financials.periodLabel || "Today";
  const payrollExpenses = financials.payrollExpenses ?? 0;
  const operationalExpenses = financials.operationalExpenses ?? 0;
  const monthlyExpenses = financials.monthlyExpenses ?? financials.expenses;

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 md:p-6 shadow-xs flex flex-col justify-between space-y-5 h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Banknote className="size-4" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-foreground">
              Expense &amp; Cost Analytics
            </h3>
            <p className="text-xs text-muted-foreground">
              Staff payroll &amp; operational spend trends ({periodLabel})
            </p>
          </div>
        </div>

        <Link
          href="/pms/finance/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline self-start sm:self-auto"
        >
          Expense Ledger
          <ExternalLink className="size-3" />
        </Link>
      </div>

      {/* Main Bar Chart */}
      <ExpenseChart
        dailyTrends={financials.dailyTrends}
        weeklyTrends={financials.weeklyTrends}
        monthlyTrends={financials.monthlyTrends}
      />

      {/* Compact 4-Stat Expense Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border/60">
        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Expenses ({periodLabel})</span>
            <Banknote className="size-3.5 text-rose-500" />
          </div>
          <p className="mt-1 text-sm font-bold text-rose-600 dark:text-rose-400">
            {formatBDT(financials.expenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Payroll ({periodLabel})</span>
            <Users className="size-3.5 text-rose-500" />
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">
            {formatBDT(payrollExpenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Ops &amp; Funds</span>
            <Layers className="size-3.5 text-amber-500" />
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">
            {formatBDT(operationalExpenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>MTD Expenses</span>
            <CalendarRange className="size-3.5 text-muted-foreground" />
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">
            {formatBDT(monthlyExpenses)}
          </p>
        </div>
      </div>
    </div>
  );
}
