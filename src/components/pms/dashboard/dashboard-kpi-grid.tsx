"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  BedDouble,
  ChevronRight,
  Coins,
  Lock,
  LogIn,
} from "lucide-react";
import { formatBDT, formatPercentage } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";
import type {
  FinancialOverview,
  HotelOverviewKpis,
  RoomStatusDistribution,
} from "@/types/dashboard";

interface DashboardKpiGridProps {
  kpis: HotelOverviewKpis;
  roomStatuses: RoomStatusDistribution[];
  financials: FinancialOverview | null;
  canViewFinancials: boolean;
  dateFilter?: "today" | "week" | "month";
}

const BAR_COLORS: Record<string, string> = {
  Available: "bg-emerald-500",
  Occupied: "bg-sky-500",
  Cleaning: "bg-amber-500",
  Maintenance: "bg-purple-500",
  Blocked: "bg-rose-500",
};

export function DashboardKpiGrid({
  kpis,
  roomStatuses,
  financials,
  canViewFinancials,
  dateFilter = "today",
}: DashboardKpiGridProps) {
  const prefix =
    kpis.periodTitlePrefix ||
    (dateFilter === "week"
      ? "This Week's"
      : dateFilter === "month"
      ? "This Month's"
      : "Today's");

  const comparisonLabel =
    kpis.comparisonPeriodLabel ||
    (dateFilter === "week"
      ? "vs last week"
      : dateFilter === "month"
      ? "vs last month"
      : "vs yesterday");

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {/* 1. Occupancy & Room Status Distribution */}
      <Link
        href="/pms/rooms/status"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 2xl:p-5 shadow-xs transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <BedDouble className="size-5" />
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                  kpis.occupancyChangePercentage >= 0
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                )}
              >
                {kpis.occupancyChangePercentage >= 0 ? (
                  <ArrowUpRight className="size-3" />
                ) : (
                  <ArrowDownRight className="size-3" />
                )}
                {formatPercentage(kpis.occupancyChangePercentage, true)}
              </span>
              <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
            </div>
          </div>

          <div className="mt-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              Occupancy & Inventory ({kpis.totalPhysicalRooms} Keys)
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight text-foreground">
                {kpis.occupancyRate.toFixed(1)}%
              </span>
              <span className="text-[11px] text-muted-foreground">
                {comparisonLabel} ({kpis.occupancyRateYesterday.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Embedded Segmented Room Bar */}
          <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-muted/70">
            {roomStatuses.map((item) => {
              if (item.count <= 0) return null;
              return (
                <div
                  key={item.status}
                  style={{ width: `${item.percentage}%` }}
                  className={cn("h-full", BAR_COLORS[item.status] || "bg-slate-400")}
                  title={`${item.status}: ${item.count} (${item.percentage}%)`}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
          <span className="text-muted-foreground">
            Avail <strong className="text-emerald-600 dark:text-emerald-400">{kpis.availableRooms}</strong>
          </span>
          <span className="text-muted-foreground">
            Occ <strong className="text-sky-600 dark:text-sky-400">{kpis.occupiedRooms}</strong>
          </span>
          <span className="text-muted-foreground">
            Clean <strong className="text-amber-600 dark:text-amber-400">{kpis.cleaningRooms}</strong>
          </span>
          <span className="text-muted-foreground">
            OOS <strong className="text-rose-600 dark:text-rose-400">{kpis.outOfServiceRooms}</strong>
          </span>
        </div>
      </Link>

      {/* 2. Period Revenue & Net Operating Margin */}
      <Link
        href={canViewFinancials ? "/pms/finance" : "/pms/dashboard"}
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 2xl:p-5 shadow-xs transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Coins className="size-5" />
            </div>

            {canViewFinancials ? (
              <div className="flex items-center gap-1.5">
                {kpis.revenueChangePercentage !== null ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                      kpis.revenueChangePercentage >= 0
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    )}
                  >
                    {kpis.revenueChangePercentage >= 0 ? (
                      <ArrowUpRight className="size-3" />
                    ) : (
                      <ArrowDownRight className="size-3" />
                    )}
                    {formatPercentage(kpis.revenueChangePercentage, true)}
                  </span>
                ) : (
                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Realized
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Lock className="size-2.5" />
                Restricted
              </span>
            )}
          </div>

          <div className="mt-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              {prefix} Realized Revenue
            </p>
            {canViewFinancials ? (
              <>
                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                  {formatBDT(kpis.todaysRealizedRevenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Room {formatBDT(kpis.todaysRoomRevenue)} · F&B {formatBDT(kpis.todaysServiceRevenue)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm italic text-muted-foreground">
                Financial authorization required
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px]">
          {canViewFinancials && financials ? (
            <>
              <span className="text-muted-foreground">
                Net Profit:{" "}
                <strong
                  className={cn(
                    financials.netOperatingProfit >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  )}
                >
                  {formatBDT(financials.netOperatingProfit)}
                </strong>
              </span>
              <span className="text-muted-foreground">
                {kpis.revenueChangePercentage !== null ? comparisonLabel : `MTD ${formatBDT(financials.monthlyRevenue)}`}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Finance locked</span>
          )}
        </div>
      </Link>

      {/* 3. Period Operating Expenses */}
      <Link
        href={canViewFinancials ? "/pms/finance/transactions" : "/pms/dashboard"}
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 2xl:p-5 shadow-xs transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Banknote className="size-5" />
            </div>

            {canViewFinancials ? (
              <div className="flex items-center gap-1.5">
                {kpis.expensesChangePercentage !== null && kpis.expensesChangePercentage !== undefined ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                      kpis.expensesChangePercentage <= 0
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    )}
                  >
                    {kpis.expensesChangePercentage >= 0 ? (
                      <ArrowUpRight className="size-3" />
                    ) : (
                      <ArrowDownRight className="size-3" />
                    )}
                    {formatPercentage(kpis.expensesChangePercentage, true)}
                  </span>
                ) : (
                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Outflow
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Lock className="size-2.5" />
                Restricted
              </span>
            )}
          </div>

          <div className="mt-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              {prefix} Operating Expenses
            </p>
            {canViewFinancials ? (
              <>
                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                  {formatBDT(kpis.todaysExpenses)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Payroll {formatBDT(kpis.todaysPayrollExpenses)} · Ops {formatBDT(kpis.todaysOperationalExpenses)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm italic text-muted-foreground">
                Financial authorization required
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px]">
          {canViewFinancials && financials ? (
            <>
              <span className="text-muted-foreground">
                Entries:{" "}
                <strong className="text-foreground">
                  {financials.expensesCount ?? 0}
                </strong>
              </span>
              <span className="text-muted-foreground">
                {kpis.expensesChangePercentage !== null && kpis.expensesChangePercentage !== undefined
                  ? comparisonLabel
                  : `MTD ${formatBDT(financials.monthlyExpenses ?? financials.expenses)}`}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Finance locked</span>
          )}
        </div>
      </Link>

      {/* 4. Yield Metrics (ADR / RevPAR) & Reservation Pipeline */}
      <Link
        href="/pms/reservations"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 2xl:p-5 shadow-xs transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <BarChart3 className="size-5" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground border border-border/60">
                Yield
              </span>
              <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
            </div>
          </div>

          <div className="mt-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              ADR & RevPAR ({kpis.sellableRooms} Sellable)
            </p>
            {canViewFinancials ? (
              <>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tracking-tight text-foreground">
                    {formatBDT(kpis.averageDailyRate)}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    ADR
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  RevPAR: <strong className="text-foreground">{formatBDT(kpis.revPar)}</strong>
                </p>
              </>
            ) : (
              <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                {kpis.activeReservationsCount} Active
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          <span className="text-muted-foreground">
            Confirmed <strong className="text-emerald-600 dark:text-emerald-400">{kpis.confirmedReservationsCount}</strong>
          </span>
          <span className="text-muted-foreground">
            Pending <strong className="text-amber-600 dark:text-amber-400">{kpis.pendingReservationsCount}</strong>
          </span>
          <span className="text-muted-foreground">
            Cancel <strong className="text-foreground">{kpis.cancelledReservationsCount}</strong>
          </span>
        </div>
      </Link>

      {/* 5. Front Desk Flow & Folio Receivables */}
      <Link
        href="/pms/front-desk/arrivals"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 2xl:p-5 shadow-xs transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <LogIn className="size-5" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground border border-border/60">
                Front Desk
              </span>
              <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
            </div>
          </div>

          <div className="mt-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              {prefix} Arrivals & Departures
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              {kpis.todaysArrivalsTotal}{" "}
              <span className="text-sm font-semibold text-muted-foreground">In</span>{" "}
              · {kpis.todaysDeparturesTotal}{" "}
              <span className="text-sm font-semibold text-muted-foreground">Out</span>
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Checked In {kpis.todaysArrivalsCheckedIn}/{kpis.todaysArrivalsTotal} · Checked Out {kpis.todaysDeparturesCheckedOut}/{kpis.todaysDeparturesTotal}
            </p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">
            Pending:{" "}
            <strong className="text-amber-600 dark:text-amber-400">
              {kpis.todaysArrivalsPending} in / {kpis.todaysDeparturesPending} out
            </strong>
          </span>
          {canViewFinancials && financials && (
            <span className="text-muted-foreground">
              Due:{" "}
              <strong
                className={cn(
                  financials.outstandingGuestBalances > 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {formatBDT(financials.outstandingGuestBalances)}
              </strong>
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
