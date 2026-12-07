"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";
import { DashboardHeader } from "./dashboard-header";
import { DashboardKpiGrid } from "./dashboard-kpi-grid";
import { ArrivalsDeparturesPanel } from "./arrivals-departures-panel";
import { RevenueOverview } from "./revenue-overview";
import { ExpenseOverview } from "./expense-overview";
import { DepartmentOverviewGrid } from "./department-overview-grid";
import { ExecutiveApprovalsCard } from "./executive-approvals-card";
import { SystemGovernancePanel } from "./system-governance-panel";
import { RecentActivities } from "./recent-activities";
import { PendingActions } from "./pending-actions";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { getDashboardOverview } from "@/lib/dashboard-api";
import { createDashboardHubConnection } from "@/lib/dashboard-signalr";
import type { DashboardOverviewResponse } from "@/types/dashboard";

export function DashboardContent() {
  const { user } = useAuth();

  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [isLive, setIsLive] = useState<boolean>(true);
  const [isWsConnected, setIsWsConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<"today" | "week" | "month">("today");

  const dateFilterRef = useRef(dateFilter);
  useEffect(() => {
    dateFilterRef.current = dateFilter;
  }, [dateFilter]);

  const loadDashboardData = useCallback(
    async (silentRefresh = false, targetFilter: "today" | "week" | "month" = dateFilterRef.current) => {
      if (!silentRefresh) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const result = await getDashboardOverview(targetFilter);
        setData(result.data);
        setIsLive(result.isLive);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load dashboard data.";
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial load & period changes
  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadDashboardData(Boolean(data), dateFilter);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilter, loadDashboardData]);

  // Persistent SignalR WebSocket connection + 60s heartbeat fallback
  useEffect(() => {
    const hubConnection = createDashboardHubConnection(
      () => {
        void loadDashboardData(true, dateFilterRef.current);
      },
      (connected) => {
        setIsWsConnected(connected);
      }
    );

    if (hubConnection) {
      hubConnection
        .start()
        .then(() => {
          setIsWsConnected(true);
        })
        .catch(() => {
          setIsWsConnected(false);
        });
    }

    const interval = setInterval(() => {
      void loadDashboardData(true, dateFilterRef.current);
    }, 60000);

    return () => {
      clearInterval(interval);
      if (hubConnection) {
        void hubConnection.stop();
      }
    };
  }, [loadDashboardData]);

  const displayName =
    user?.fullName || data?.userContext.fullName || "Hotel Manager";

  const isSuperAdmin =
    Boolean(user?.roles?.includes(ROLES.SUPER_ADMIN)) ||
    Boolean(data?.userContext.isSuperAdmin);

  const canViewFinancials =
    isSuperAdmin ||
    Boolean(user?.roles?.includes(ROLES.ADMIN)) ||
    Boolean(user?.roles?.includes(ROLES.FINANCE_MANAGER)) ||
    Boolean(data?.kpis.canViewFinancials);

  if (isLoading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] rounded-3xl border border-destructive/30 bg-destructive/5 p-8 text-center max-w-xl mx-auto space-y-4">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Unable to Load PMS Dashboard
          </h2>
          <p className="text-xs text-muted-foreground mt-1 max-w-md">{error}</p>
        </div>
        <Button
          type="button"
          onClick={() => void loadDashboardData(false, dateFilter)}
          className="gap-2 rounded-xl"
        >
          <RefreshCw className="size-3.5" />
          Retry Connection
        </Button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto py-1">
      {!isLive && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="size-4 shrink-0" />
            <span>
              Could not reach live PMS API (authentication expired or backend offline). Showing cached fallback snapshot.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadDashboardData(false, dateFilter)}
            className="h-7 rounded-lg text-xs"
          >
            Reconnect
          </Button>
        </div>
      )}

      {/* BAND 1: Executive Greeting, Configured Location Weather & Period Selector */}
      <DashboardHeader
        displayName={displayName}
        propertyName={data.propertyName}
        propertyTagline={data.propertyTagline}
        totalPhysicalRooms={data.kpis.totalPhysicalRooms}
        isSuperAdmin={isSuperAdmin}
        isLive={isLive || isWsConnected}
        periodSubtitle={data.periodSubtitle || data.currentDateFormatted}
        hotelAddress={data.hotelAddress || data.weather?.configuredAddress}
        weather={data.weather}
        dateFilter={dateFilter}
        onDateFilterChange={(filter) => setDateFilter(filter)}
      />

      {/* Compact Priority Action Alert Strip */}
      <PendingActions actions={data.pendingActions} />

      {/* BAND 2: 5 Core Executive KPI Cards (with embedded 5-segment Room Status Bar & Expenses) */}
      <DashboardKpiGrid
        kpis={data.kpis}
        roomStatuses={data.roomStatuses}
        financials={data.financials}
        canViewFinancials={canViewFinancials}
        dateFilter={dateFilter}
      />

      {/* BAND 3: Financial Charts (Revenue + Expenses) & Front Desk Pipeline */}
      {canViewFinancials && data.financials?.canAccess ? (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
            <RevenueOverview
              financials={data.financials}
              canViewFinancials={canViewFinancials}
            />
            <ExpenseOverview
              financials={data.financials}
              canViewFinancials={canViewFinancials}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7">
              <ArrivalsDeparturesPanel
                arrivals={data.todaysArrivals}
                departures={data.todaysDepartures}
                upcoming={data.upcomingReservations}
                dateFilter={dateFilter}
              />
            </div>
            <div className="lg:col-span-5">
              <ExecutiveApprovalsCard executive={data.executive} />
            </div>
          </div>

          {/* BAND 4: Slim 4-Card Department & Guest Pulse Strip */}
          <DepartmentOverviewGrid
            departments={data.departments}
            executive={data.executive}
          />

          {/* BAND 5A (SuperAdmin Exclusive): Platform Errors, Security & RBAC Governance */}
          {isSuperAdmin && data.governance && (
            <SystemGovernancePanel governance={data.governance} />
          )}

          {/* BAND 5B: Live Operations Audit Feed */}
          <RecentActivities activities={data.recentActivities} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7">
              <RevenueOverview
                financials={data.financials}
                canViewFinancials={canViewFinancials}
              />
            </div>
            <div className="lg:col-span-5">
              <ArrivalsDeparturesPanel
                arrivals={data.todaysArrivals}
                departures={data.todaysDepartures}
                upcoming={data.upcomingReservations}
                dateFilter={dateFilter}
              />
            </div>
          </div>

          {/* BAND 4: Slim 4-Card Department & Guest Pulse Strip */}
          <DepartmentOverviewGrid
            departments={data.departments}
            executive={data.executive}
          />

          {/* BAND 5A (SuperAdmin Exclusive): Platform Errors, Security & RBAC Governance */}
          {isSuperAdmin && data.governance && (
            <SystemGovernancePanel governance={data.governance} />
          )}

          {/* BAND 5B: Management Approvals / Workforce + Live Operations Audit Feed */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5">
              <ExecutiveApprovalsCard executive={data.executive} />
            </div>
            <div className="lg:col-span-7">
              <RecentActivities activities={data.recentActivities} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
