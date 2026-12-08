"use client";

import React from "react";
import Link from "next/link";
import {
  Banknote,
  Coins,
  ExternalLink,
  Lock,
  Receipt,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { RevenueChart } from "./revenue-chart";
import { formatBDT } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";
import type { FinancialOverview } from "@/types/dashboard";

interface RevenueOverviewProps {
  financials: FinancialOverview | null;
  canViewFinancials: boolean;
}

export function RevenueOverview({
  financials,
  canViewFinancials,
}: RevenueOverviewProps) {
  if (!canViewFinancials || !financials || !financials.canAccess) {
    return (
      <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs flex flex-col justify-center">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Lock className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Financial Overview & Revenue Trends
              </h3>
              <p className="text-xs text-muted-foreground">
                Protected financial reporting domain
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground border border-border/60">
            <ShieldAlert className="size-3.5" />
            Restricted
          </span>
        </div>
      </div>
    );
  }

  const periodLabel = financials.periodLabel || "Today";

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 md:p-6 shadow-xs flex flex-col justify-between space-y-5 h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Coins className="size-4" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-foreground">
              Revenue & Cashflow Analytics
            </h3>
            <p className="text-xs text-muted-foreground">
              Realized Room + F&B revenue & occupancy rate ({periodLabel})
            </p>
          </div>
        </div>

        <Link
          href="/pms/finance"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline self-start sm:self-auto"
        >
          Finance Ledger
          <ExternalLink className="size-3" />
        </Link>
      </div>

      {/* Main Chart */}
      <RevenueChart
        dailyTrends={financials.dailyTrends}
        weeklyTrends={financials.weeklyTrends}
        monthlyTrends={financials.monthlyTrends}
      />

      {/* Compact 4-Stat Ledger Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border/60">
        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Collected ({periodLabel})</span>
            <Coins className="size-3.5 text-emerald-500" />
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">
            {formatBDT(financials.totalPaymentsCollected)}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Expenses ({periodLabel})</span>
            <Banknote className="size-3.5 text-rose-500" />
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">
            {formatBDT(financials.expenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              Refunds{" "}
              {typeof financials.refundsCount === "number"
                ? `(${financials.refundsCount})`
                : ""}
            </span>
            <Wallet className="size-3.5 text-muted-foreground" />
          </div>
          <p className="mt-1 text-sm font-bold text-foreground">
            {formatBDT(financials.refunds)}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Folio Receivables</span>
            <Receipt className="size-3.5 text-amber-500" />
          </div>
          <p
            className={cn(
              "mt-1 text-sm font-bold",
              financials.outstandingGuestBalances > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-emerald-600 dark:text-emerald-400"
            )}
          >
            {formatBDT(financials.outstandingGuestBalances)}
          </p>
        </div>
      </div>
    </div>
  );
}
