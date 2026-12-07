"use client";

import React, { useState } from "react";
import { formatBDT } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";
import type { RevenueTrendPoint } from "@/types/dashboard";

export interface FinancialTrendBarSeriesConfig {
  primaryLabel: string;
  primaryShortLabel: string;
  primaryBarClassName: string;
  primaryDotClassName: string;
  primaryTextClassName: string;
  secondaryLabel: string;
  secondaryShortLabel: string;
  secondaryBarClassName: string;
  secondaryDotClassName: string;
  secondaryTextClassName: string;
  extraLegendLabel?: string;
  extraLegendLineClassName?: string;
  extraTooltipTextClassName?: string;
  hoverRingClassName?: string;
  hoverLabelClassName?: string;
  extractPoint: (point: RevenueTrendPoint) => {
    periodLabel: string;
    primaryValue: number;
    secondaryValue: number;
    totalValue: number;
    extraText?: string;
  };
}

interface FinancialTrendBarChartProps {
  dailyTrends: RevenueTrendPoint[];
  weeklyTrends: RevenueTrendPoint[];
  monthlyTrends: RevenueTrendPoint[];
  config: FinancialTrendBarSeriesConfig;
}

const PERIOD_OPTIONS: Array<{ key: "daily" | "weekly" | "monthly"; label: string }> = [
  { key: "daily", label: "Daily (7 Days)" },
  { key: "weekly", label: "Weekly (4 Weeks)" },
  { key: "monthly", label: "Monthly (6 Months)" },
];

export function FinancialTrendBarChart({
  dailyTrends,
  weeklyTrends,
  monthlyTrends,
  config,
}: FinancialTrendBarChartProps) {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("daily");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const activePoints =
    period === "daily"
      ? dailyTrends
      : period === "weekly"
      ? weeklyTrends
      : monthlyTrends;

  const mappedPoints = activePoints.map(config.extractPoint);
  const maxTotal = Math.max(...mappedPoints.map((p) => p.totalValue), 10000);
  const hoveredPoint = hoveredIndex !== null ? mappedPoints[hoveredIndex] : null;

  return (
    <div className="space-y-4">
      {/* View Period Selector & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <div className="flex items-center rounded-xl border border-border/70 bg-background/80 p-1 shadow-xs">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setPeriod(opt.key);
                setHoveredIndex(null);
              }}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                period === opt.key
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-sm", config.primaryDotClassName)} />
            <span className="text-muted-foreground">{config.primaryLabel}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-sm", config.secondaryDotClassName)} />
            <span className="text-muted-foreground">{config.secondaryLabel}</span>
          </div>
          {config.extraLegendLabel && (
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "h-0.5 w-3 rounded-full",
                  config.extraLegendLineClassName || "bg-amber-500"
                )}
              />
              <span className="text-muted-foreground">{config.extraLegendLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bar Chart Container */}
      <div className="w-full overflow-x-auto pb-3 pt-6 scrollbar-thin">
        <div className="min-w-[520px] sm:min-w-0 w-full relative">
          {hoveredPoint && (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-border/80 bg-popover px-3 py-1.5 shadow-md text-xs text-popover-foreground whitespace-nowrap transition-all duration-200">
              <span className="font-bold text-foreground">{hoveredPoint.periodLabel}</span>
              <span className="text-border">•</span>
              <span>
                Total: <strong>{formatBDT(hoveredPoint.totalValue)}</strong>
              </span>
              <span className="text-border">•</span>
              <span className={cn("font-medium", config.primaryTextClassName)}>
                {config.primaryShortLabel}: {formatBDT(hoveredPoint.primaryValue)}
              </span>
              <span className="text-border">•</span>
              <span className={cn("font-medium", config.secondaryTextClassName)}>
                {config.secondaryShortLabel}: {formatBDT(hoveredPoint.secondaryValue)}
              </span>
              {hoveredPoint.extraText && (
                <>
                  <span className="text-border">•</span>
                  <span className={cn("font-semibold", config.extraTooltipTextClassName || "text-muted-foreground")}>
                    {hoveredPoint.extraText}
                  </span>
                </>
              )}
            </div>
          )}

          <div className="flex items-end justify-between gap-2 sm:gap-4 h-48 sm:h-56 pt-8 pb-4 border-b border-border/60">
            {mappedPoints.map((point, idx) => {
              const isHovered = hoveredIndex === idx;
              const hasValue = point.totalValue > 0;
              const rawHeight = (point.totalValue / maxTotal) * 100;
              const totalHeight = hasValue ? Math.min(100, Math.max(8, rawHeight)) : 5;
              const secondaryPct = hasValue ? (point.secondaryValue / point.totalValue) * 100 : 0;
              const primaryPct = hasValue ? (point.primaryValue / point.totalValue) * 100 : 0;

              return (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="group relative flex-1 flex flex-col items-center h-full justify-end cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-full max-w-[48px] rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-300 shadow-xs",
                      !hasValue && "bg-muted-foreground/20",
                      isHovered
                        ? cn(
                            "ring-2 ring-offset-2 ring-offset-background scale-105",
                            config.hoverRingClassName || "ring-primary"
                          )
                        : "opacity-90 hover:opacity-100"
                    )}
                    style={{ height: `${totalHeight}%` }}
                  >
                    {hasValue && (
                      <>
                        <div
                          style={{ height: `${secondaryPct}%` }}
                          className={cn("w-full transition-colors", config.secondaryBarClassName)}
                        />
                        <div
                          style={{ height: `${primaryPct}%` }}
                          className={cn("w-full transition-colors", config.primaryBarClassName)}
                        />
                      </>
                    )}
                  </div>

                  <div className="mt-2 text-center">
                    <span
                      className={cn(
                        "block text-[11px] font-medium transition-colors",
                        isHovered
                          ? cn("font-bold", config.hoverLabelClassName || "text-primary")
                          : "text-muted-foreground"
                      )}
                    >
                      {point.periodLabel}
                    </span>
                    <span className="block text-[10px] text-muted-foreground/80 font-mono">
                      {formatBDT(point.totalValue)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="sm:hidden text-right">
        <span className="text-[10px] text-muted-foreground/70">
          ← Swipe chart to view all dates →
        </span>
      </div>
    </div>
  );
}
