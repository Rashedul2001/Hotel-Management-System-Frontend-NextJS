"use client";

import React from "react";
import {
  FinancialTrendBarChart,
  type FinancialTrendBarSeriesConfig,
} from "./financial-trend-bar-chart";
import type { RevenueTrendPoint } from "@/types/dashboard";

interface ExpenseChartProps {
  dailyTrends: RevenueTrendPoint[];
  weeklyTrends: RevenueTrendPoint[];
  monthlyTrends: RevenueTrendPoint[];
}

const EXPENSE_CHART_CONFIG: FinancialTrendBarSeriesConfig = {
  primaryLabel: "Staff Payroll",
  primaryShortLabel: "Payroll",
  primaryBarClassName: "bg-rose-500",
  primaryDotClassName: "bg-rose-500",
  primaryTextClassName: "text-rose-600 dark:text-rose-400",
  secondaryLabel: "Operations & Funds",
  secondaryShortLabel: "Ops",
  secondaryBarClassName: "bg-amber-500/90",
  secondaryDotClassName: "bg-amber-500",
  secondaryTextClassName: "text-amber-600 dark:text-amber-400",
  hoverRingClassName: "ring-rose-500",
  hoverLabelClassName: "text-rose-600 dark:text-rose-400",
  extractPoint: (point) => {
    const payroll = point.payrollExpenses ?? 0;
    const ops = point.operationalExpenses ?? 0;
    const total = point.totalExpenses ?? payroll + ops;
    return {
      periodLabel: point.periodLabel,
      primaryValue: payroll,
      secondaryValue: ops,
      totalValue: total,
    };
  },
};

export function ExpenseChart({
  dailyTrends,
  weeklyTrends,
  monthlyTrends,
}: ExpenseChartProps) {
  return (
    <FinancialTrendBarChart
      dailyTrends={dailyTrends}
      weeklyTrends={weeklyTrends}
      monthlyTrends={monthlyTrends}
      config={EXPENSE_CHART_CONFIG}
    />
  );
}
