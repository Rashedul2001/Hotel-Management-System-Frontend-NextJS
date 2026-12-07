"use client";

import React from "react";
import {
  FinancialTrendBarChart,
  type FinancialTrendBarSeriesConfig,
} from "./financial-trend-bar-chart";
import type { RevenueTrendPoint } from "@/types/dashboard";

interface RevenueChartProps {
  dailyTrends: RevenueTrendPoint[];
  weeklyTrends: RevenueTrendPoint[];
  monthlyTrends: RevenueTrendPoint[];
}

const REVENUE_CHART_CONFIG: FinancialTrendBarSeriesConfig = {
  primaryLabel: "Room Revenue",
  primaryShortLabel: "Room",
  primaryBarClassName: "bg-primary",
  primaryDotClassName: "bg-primary",
  primaryTextClassName: "text-primary",
  secondaryLabel: "F&B Service Revenue",
  secondaryShortLabel: "F&B",
  secondaryBarClassName: "bg-emerald-500/90",
  secondaryDotClassName: "bg-emerald-500",
  secondaryTextClassName: "text-emerald-600 dark:text-emerald-400",
  extraLegendLabel: "Occupancy %",
  extraLegendLineClassName: "bg-amber-500",
  extraTooltipTextClassName: "text-amber-600 dark:text-amber-400",
  hoverRingClassName: "ring-primary",
  hoverLabelClassName: "text-primary",
  extractPoint: (point) => ({
    periodLabel: point.periodLabel,
    primaryValue: point.roomRevenue,
    secondaryValue: point.serviceRevenue,
    totalValue: point.totalRevenue,
    extraText: `${point.occupancyRate}% Occ`,
  }),
};

export function RevenueChart({
  dailyTrends,
  weeklyTrends,
  monthlyTrends,
}: RevenueChartProps) {
  return (
    <FinancialTrendBarChart
      dailyTrends={dailyTrends}
      weeklyTrends={weeklyTrends}
      monthlyTrends={monthlyTrends}
      config={REVENUE_CHART_CONFIG}
    />
  );
}
