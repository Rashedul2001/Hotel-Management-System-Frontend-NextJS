"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useDebouncedCallback } from "use-debounce";
import {
  ShieldAlert,
  Activity,
  Calendar,
  DollarSign,
  KeyRound,
  Server,
  AlertTriangle,
  Search,
  RefreshCw,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  User,
  Laptop,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getAuditLogs,
  getAuditLogSummary,
  getSystemLogs,
  getSystemLogSummary,
  getClientErrors,
  getClientErrorSummary,
  triggerLogCleanup,
  type AuditLogItem,
  type AuditLogSummary,
  type SystemLogItem,
  type SystemLogSummary,
  type ClientErrorLogItem,
} from "@/lib/audit-logs-api";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { toast } from "sonner";

interface AuditLogsViewProps {
  initialSection?: string;
}

type TabType =
  | "user-activity"
  | "reservations"
  | "financial"
  | "roles"
  | "events"
  | "client-errors";

export function AuditLogsView({ initialSection }: AuditLogsViewProps) {
  // Determine active tab from route section (6 canonical tabs)
  const activeTab = useMemo<TabType>(() => {
    switch (initialSection?.toLowerCase()) {
      case "reservations":
        return "reservations";
      case "payments":
      case "financial":
        return "financial";
      case "roles":
      case "permissions":
        return "roles";
      case "events":
      case "system":
      case "serilog":
      case "system-logs":
        return "events";
      case "client-errors":
      case "frontend-errors":
        return "client-errors";
      default:
        return "user-activity";
    }
  }, [initialSection]);

  // Loading & Data State
  const [loading, setLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditSummary, setAuditSummary] = useState<AuditLogSummary | null>(null);

  const [systemLogs, setSystemLogs] = useState<SystemLogItem[]>([]);
  const [systemTotal, setSystemTotal] = useState(0);
  const [systemSummary, setSystemSummary] = useState<SystemLogSummary | null>(null);

  const [clientErrors, setClientErrors] = useState<ClientErrorLogItem[]>([]);
  const [clientErrorsTotal, setClientErrorsTotal] = useState(0);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");
  const [dateRange, setDateRange] = useState<"all" | "today" | "7days" | "30days">("all");
  const [page, setPage] = useState(1);
  const limit = 20;

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearchQuery(value);
    setPage(1);
  }, 350);

  // Modals
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLogItem | null>(null);
  const [selectedSystemLog, setSelectedSystemLog] = useState<SystemLogItem | null>(null);
  const [selectedClientError, setSelectedClientError] = useState<ClientErrorLogItem | null>(null);
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);

  // Calculate Start Date for filters
  const startDate = useMemo(() => {
    const now = new Date();
    if (dateRange === "today") {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return today.toISOString();
    }
    if (dateRange === "7days") {
      const past = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return past.toISOString();
    }
    if (dateRange === "30days") {
      const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return past.toISOString();
    }
    return undefined;
  }, [dateRange]);

  // Fetch appropriate dataset + shared KPI summaries
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const summariesPromise = Promise.all([
        getAuditLogSummary().catch(() => null),
        getSystemLogSummary().catch(() => null),
        getClientErrorSummary().catch(() => null),
      ]);

      if (activeTab === "events") {
        const [res, [aSum, sSum, cSum]] = await Promise.all([
          getSystemLogs({
            search: searchQuery || undefined,
            level: levelFilter !== "All" ? levelFilter : undefined,
            startDate,
            page,
            limit,
          }),
          summariesPromise,
        ]);
        setSystemLogs(res.items || []);
        setSystemTotal(res.total || 0);
        if (aSum) setAuditSummary(aSum);
        if (sSum) setSystemSummary(sSum);
        if (cSum) setClientErrorsTotal(cSum.total ?? 0);
      } else if (activeTab === "client-errors") {
        const [res, [aSum, sSum]] = await Promise.all([
          getClientErrors({
            search: searchQuery || undefined,
            severity: levelFilter !== "All" ? levelFilter : undefined,
            startDate,
            page,
            limit,
          }),
          summariesPromise,
        ]);
        setClientErrors(res.items || []);
        setClientErrorsTotal(res.total || 0);
        if (aSum) setAuditSummary(aSum);
        if (sSum) setSystemSummary(sSum);
      } else {
        // Audit Logs (with consolidated tab-specific categories)
        let category: string | undefined = categoryFilter !== "All" ? categoryFilter : undefined;
        if (activeTab === "reservations") category = "Reservations,FrontDesk";
        else if (activeTab === "financial") category = "Payments,RoomService";
        else if (activeTab === "roles") category = "Roles,Security";

        const [res, [aSum, sSum, cSum]] = await Promise.all([
          getAuditLogs({
            search: searchQuery || undefined,
            category,
            startDate,
            page,
            limit,
          }),
          summariesPromise,
        ]);
        setAuditLogs(res.items || []);
        setAuditTotal(res.total || 0);
        if (aSum) setAuditSummary(aSum);
        if (sSum) setSystemSummary(sSum);
        if (cSum) setClientErrorsTotal(cSum.total ?? 0);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load logs";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, categoryFilter, levelFilter, startDate, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset filters when switching tabs
  const resetTabFilters = () => {
    debouncedSearch.cancel();
    setPage(1);
    setSearchInput("");
    setSearchQuery("");
    setLevelFilter("All");
  };

  const handleManualCleanup = async () => {
    try {
      setIsCleaning(true);
      const res = await triggerLogCleanup();
      toast.success(res.message || "Log retention cleanup executed successfully.");
      setCleanupModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to execute cleanup");
    } finally {
      setIsCleaning(false);
    }
  };

  const totalPages = useMemo(() => {
    const total =
      activeTab === "events"
        ? systemTotal
        : activeTab === "client-errors"
        ? clientErrorsTotal
        : auditTotal;
    return Math.max(1, Math.ceil(total / limit));
  }, [activeTab, systemTotal, clientErrorsTotal, auditTotal]);

  const formatCompactDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(d);
    } catch {
      return dateStr;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(d);
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* HEADER & RETENTION NOTICE                                */}
      {/* ========================================================= */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Audit Logs & Activity Trail
              </h1>
              <p className="text-sm text-muted-foreground">
                Data-driven audit tracking, Serilog backend system logs, and frontend error telemetry.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchData()}
            disabled={loading}
            className="h-9 gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCleanupModalOpen(true)}
            className="h-9 gap-2 border-amber-500/30 text-amber-600 hover:bg-amber-500/10 dark:text-amber-400"
          >
            <Trash2 className="h-4 w-4" />
            Prune Old Logs
          </Button>
        </div>
      </div>

      {/* Auto-Retention Banner */}
      <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2 text-primary font-medium">
          <Database className="h-4 w-4 shrink-0" />
          <span>
            Automated Retention Policy: Audit logs older than <strong>60 days</strong> and Serilog / Client logs older than <strong>30 days</strong> are purged every 6 hours automatically.
          </span>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> Policy Active
        </span>
      </div>

      {/* ========================================================= */}
      {/* KPI METRICS OVERVIEW                                      */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Total Audits */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Audited Events
            </span>
            <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-600 dark:text-blue-400">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {auditSummary?.totalCount?.toLocaleString() ?? auditTotal.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Recorded in database actions</p>
          </div>
        </div>

        {/* Card 2: Today's Events */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Activity Today
            </span>
            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {auditSummary?.todayCount?.toLocaleString() ?? 0}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Last 24 hours</p>
          </div>
        </div>

        {/* Card 3: System Events (Serilog) */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              System Events
            </span>
            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-600 dark:text-purple-400">
              <Server className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {systemSummary?.totalCount?.toLocaleString() ?? systemTotal.toLocaleString()}
            </p>
            {systemSummary?.errorCount ? (
              <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                ({systemSummary.errorCount} Errors)
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Backend application &amp; Serilog logs</p>
        </div>

        {/* Card 4: Client Error Telemetry */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Client Errors
            </span>
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {clientErrorsTotal.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Filtered & Bot protected</p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* NAVIGATION TABS (6 CONSOLIDATED SECTIONS)                  */}
      {/* ========================================================= */}
      <div className="border-b border-border scrollbar-none">
        <div className="flex space-x-1 pb-1 overflow-x-auto scrollbar-thin scrollbar-thumb-rounded-full scrollbar-track-rounded-full scrollbar-thumb-muted/50 scrollbar-track-muted/10">
          <Link
            href="/pms/audit-logs"
            onClick={resetTabFilters}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "user-activity"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <User className="h-4 w-4" />
            User Activity
          </Link>

          <Link
            href="/pms/audit-logs/reservations"
            onClick={resetTabFilters}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "reservations"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Calendar className="h-4 w-4" />
            Reservations
          </Link>

          <Link
            href="/pms/audit-logs/financial"
            onClick={resetTabFilters}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "financial"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <DollarSign className="h-4 w-4" />
            Financial Logs
          </Link>

          <Link
            href="/pms/audit-logs/roles"
            onClick={resetTabFilters}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "roles"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Roles &amp; Access Changes
          </Link>

          <Link
            href="/pms/audit-logs/events"
            onClick={resetTabFilters}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "events"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <FileText className="h-4 w-4" />
            System Events
          </Link>

          <Link
            href="/pms/audit-logs/client-errors"
            onClick={resetTabFilters}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "client-errors"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Laptop className="h-4 w-4" />
            Client Errors
          </Link>
        </div>
      </div>

      {/* ========================================================= */}
      {/* FILTER BAR                                                */}
      {/* ========================================================= */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder={
                activeTab === "events"
                  ? "Search by message, trace id, source context..."
                  : activeTab === "client-errors"
                  ? "Search by error message, component, URL..."
                  : "Search by actor, action, details, entity..."
              }
              value={searchInput}
              onChange={(e) => {
                const value = e.target.value;
                setSearchInput(value);
                debouncedSearch(value);
              }}
              className="pl-9"
            />
          </div>

          {activeTab === "user-activity" ? (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="All">All Categories</option>
              <option value="Authentication">Authentication</option>
              <option value="Users">Users</option>
              <option value="Staff">Staff</option>
              <option value="Departments">Departments</option>
              <option value="Reservations">Reservations</option>
              <option value="FrontDesk">Front Desk</option>
              <option value="Payments">Payments</option>
              <option value="RoomService">Room Service</option>
              <option value="Roles">Roles & Access</option>
              <option value="Security">Security</option>
              <option value="Rooms">Rooms</option>
              <option value="SystemSettings">System Settings</option>
              <option value="Gallery">Gallery</option>
              <option value="Communications">Communications</option>
            </select>
          ) : null}

          {activeTab === "events" ? (
            <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="All">All Levels</option>
              <option value="Information">Information</option>
              <option value="Warning">Warning</option>
              <option value="Error">Error</option>
              <option value="Fatal">Fatal</option>
            </select>
          ) : null}

          {activeTab === "client-errors" ? (
            <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="All">All Severities</option>
              <option value="Error">Error</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border p-1 bg-muted/30">
            <button
              type="button"
              onClick={() => {
                setDateRange("all");
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                dateRange === "all" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => {
                setDateRange("today");
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                dateRange === "today" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                setDateRange("7days");
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                dateRange === "7days" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              onClick={() => {
                setDateRange("30days");
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                dateRange === "30days" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              30 Days
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* DATA TABLES                                               */}
      {/* ========================================================= */}
      <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2">
            <RefreshCw className="h-7 w-7 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Querying security audit logs from PostgreSQL...</p>
          </div>
        ) : activeTab === "events" ? (
          // ==================== SYSTEM EVENTS (SERILOG) TABLE ====================
          systemLogs.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center p-6">
              <Server className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-base font-medium">No system events found</p>
              <p className="text-sm text-muted-foreground">Try clearing your search term or adjusting filters.</p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto lg:overflow-x-visible">
              <table className="w-full lg:table-fixed text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="w-[15%] px-3 py-3.5">Timestamp</th>
                    <th className="w-[11%] px-3 py-3.5">Level</th>
                    <th className="w-[35%] px-3 py-3.5">Message</th>
                    <th className="w-[18%] px-3 py-3.5">Source Context</th>
                    <th className="w-[10%] px-3 py-3.5">Trace ID</th>
                    <th className="w-[11%] px-3 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {systemLogs.map((log) => {
                    const isError = log.logLevel.toLowerCase().includes("err") || log.logLevel.toLowerCase().includes("fatal");
                    const isWarn = log.logLevel.toLowerCase().includes("warn");

                    return (
                      <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-3 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap lg:whitespace-normal">
                          <span title={formatDate(log.timestamp)}>{formatCompactDate(log.timestamp)}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                              isError
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                                : isWarn
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
                            }`}
                          >
                            {log.logLevel}
                          </span>
                        </td>
                        <td className="px-3 py-3 min-w-0 font-medium text-foreground">
                          <p className="line-clamp-2 break-words" title={log.message}>
                            {log.message}
                          </p>
                        </td>
                        <td className="px-3 py-3 min-w-0 text-xs text-muted-foreground font-mono">
                          <p className="truncate" title={log.sourceContext || "System"}>
                            {log.sourceContext || "System"}
                          </p>
                        </td>
                        <td className="px-3 py-3 min-w-0 text-xs text-muted-foreground font-mono">
                          <span className="block truncate" title={log.traceId || undefined}>
                            {log.traceId ? log.traceId.slice(0, 8) : "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedSystemLog(log)}
                            className="h-8 gap-1 px-2 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === "client-errors" ? (
          // ==================== CLIENT ERRORS TABLE ====================
          clientErrors.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center p-6">
              <Laptop className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-base font-medium">No frontend client errors reported</p>
              <p className="text-sm text-muted-foreground">Client runtime errors with bot & rate-limiting protection will display here.</p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto lg:overflow-x-visible">
              <table className="w-full lg:table-fixed text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="w-[15%] px-3 py-3.5">Timestamp</th>
                    <th className="w-[10%] px-3 py-3.5">Severity</th>
                    <th className="w-[32%] px-3 py-3.5">Error Message</th>
                    <th className="w-[18%] px-3 py-3.5">URL / Component</th>
                    <th className="w-[13%] px-3 py-3.5">User / IP</th>
                    <th className="w-[12%] px-3 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {clientErrors.map((err) => (
                    <tr key={err.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-3 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap lg:whitespace-normal">
                        <span title={formatDate(err.timestamp)}>{formatCompactDate(err.timestamp)}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center rounded-md bg-rose-500/15 px-2 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400 border border-rose-500/30">
                          {err.severity}
                        </span>
                      </td>
                      <td className="px-3 py-3 min-w-0 font-medium text-foreground">
                        <p className="line-clamp-2 break-words" title={err.message}>
                          {err.message}
                        </p>
                      </td>
                      <td className="px-3 py-3 min-w-0 text-xs text-muted-foreground font-mono">
                        <p className="truncate" title={err.url || err.component || undefined}>
                          {err.url || err.component || "—"}
                        </p>
                      </td>
                      <td className="px-3 py-3 min-w-0 text-xs text-muted-foreground">
                        <p className="truncate" title={err.userEmail || err.ipAddress || "Guest"}>
                          {err.userEmail || err.ipAddress || "Guest"}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedClientError(err)}
                          className="h-8 gap-1 px-2 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Stack
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          // ==================== AUDIT LOGS TABLE ====================
          auditLogs.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center p-6">
              <ShieldAlert className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-base font-medium">No audit entries found</p>
              <p className="text-sm text-muted-foreground">
                Actions in PMS reservations, payments, staff, and settings are captured here automatically.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto lg:overflow-x-visible">
              <table className="w-full lg:table-fixed text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="w-[14%] px-3 py-3.5">Timestamp</th>
                    <th className="w-[12%] px-3 py-3.5">Category</th>
                    <th className="w-[16%] px-3 py-3.5">Action</th>
                    <th className="w-[18%] px-3 py-3.5">Actor</th>
                    <th className="w-[28%] px-3 py-3.5">Details</th>
                    <th className="w-[12%] px-3 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {auditLogs.map((log) => {
                    const cat = log.category.toLowerCase();
                    const isAuth = cat.includes("auth");
                    const isRes = cat.includes("reserv") || cat.includes("front");
                    const isPay = cat.includes("pay") || cat.includes("roomservice");
                    const isPerm = cat.includes("perm") || cat.includes("role") || cat.includes("security");
                    const detailText = log.details || `Modified ${log.entityName} ${log.entityId ?? ""}`;

                    return (
                      <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-3 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap lg:whitespace-normal">
                          <span title={formatDate(log.timestamp)}>{formatCompactDate(log.timestamp)}</span>
                        </td>
                        <td className="px-3 py-3 min-w-0">
                          <span
                            className={`inline-flex max-w-full truncate items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                              isAuth
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                                : isRes
                                ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
                                : isPay
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                                : isPerm
                                ? "bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30"
                                : "bg-primary/10 text-primary border border-primary/20"
                            }`}
                          >
                            {log.category}
                          </span>
                        </td>
                        <td className="px-3 py-3 min-w-0 font-semibold text-foreground break-words">
                          {log.action}
                        </td>
                        <td className="px-3 py-3 min-w-0 text-xs">
                          <div className="font-medium text-foreground truncate" title={log.userName || "System"}>
                            {log.userName || "System"}
                          </div>
                          <div
                            className="text-muted-foreground font-mono truncate"
                            title={log.userEmail || log.ipAddress || undefined}
                          >
                            {log.userEmail || log.ipAddress || "—"}
                          </div>
                        </td>
                        <td className="px-3 py-3 min-w-0 text-muted-foreground">
                          <p className="line-clamp-2 break-words" title={detailText}>
                            {detailText}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedAuditLog(log)}
                            className="h-8 gap-1 px-2 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* Pagination Controls */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <div>
            Showing Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 gap-1"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* AUDIT LOG DETAILS / DIFF MODAL                            */}
      {/* ========================================================= */}
      {selectedAuditLog ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Audit Log Inspection</h3>
                <p className="text-xs text-muted-foreground">ID: {selectedAuditLog.id}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedAuditLog(null)}
                className="h-8 w-8 p-0"
              >
                ✕
              </Button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/40 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Category:</span>{" "}
                  <strong className="text-foreground">{selectedAuditLog.category}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Action:</span>{" "}
                  <strong className="text-foreground">{selectedAuditLog.action}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Actor:</span>{" "}
                  <strong className="text-foreground">
                    {selectedAuditLog.userName} ({selectedAuditLog.userEmail ?? "System"})
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Timestamp:</span>{" "}
                  <span className="font-mono">{formatDate(selectedAuditLog.timestamp)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Entity:</span>{" "}
                  <span className="font-mono">
                    {selectedAuditLog.entityName} {selectedAuditLog.entityId ? `#${selectedAuditLog.entityId}` : ""}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">IP Address:</span>{" "}
                  <span className="font-mono">{selectedAuditLog.ipAddress ?? "—"}</span>
                </div>
              </div>

              {selectedAuditLog.details ? (
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Activity Summary</label>
                  <p className="mt-1 rounded-lg border bg-muted/20 p-2.5 text-sm font-medium">{selectedAuditLog.details}</p>
                </div>
              ) : null}

              {selectedAuditLog.oldValues || selectedAuditLog.newValues ? (
                <div className="space-y-3">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">State Changes (Diff)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedAuditLog.oldValues ? (
                      <div>
                        <div className="mb-1 text-xs font-semibold text-rose-500">Previous Values (Before)</div>
                        <pre className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs font-mono text-foreground overflow-x-auto max-h-48">
                          {(() => {
                            try {
                              return JSON.stringify(JSON.parse(selectedAuditLog.oldValues), null, 2);
                            } catch {
                              return selectedAuditLog.oldValues;
                            }
                          })()}
                        </pre>
                      </div>
                    ) : null}

                    {selectedAuditLog.newValues ? (
                      <div className={selectedAuditLog.oldValues ? "" : "sm:col-span-2"}>
                        <div className="mb-1 text-xs font-semibold text-emerald-500">Updated Values (After)</div>
                        <pre className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs font-mono text-foreground overflow-x-auto max-h-48">
                          {(() => {
                            try {
                              return JSON.stringify(JSON.parse(selectedAuditLog.newValues), null, 2);
                            } catch {
                              return selectedAuditLog.newValues;
                            }
                          })()}
                        </pre>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {selectedAuditLog.userAgent ? (
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Client User Agent</label>
                  <p className="mt-1 font-mono text-xs text-muted-foreground break-all rounded-lg border bg-muted/20 p-2">
                    {selectedAuditLog.userAgent}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setSelectedAuditLog(null)}>Close</Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ========================================================= */}
      {/* SERILOG SYSTEM LOG INSPECTION MODAL                      */}
      {/* ========================================================= */}
      {selectedSystemLog ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Serilog System Event</h3>
                <p className="text-xs text-muted-foreground">Level: {selectedSystemLog.logLevel}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedSystemLog(null)}
                className="h-8 w-8 p-0"
              >
                ✕
              </Button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-2">
                <div>
                  <span className="text-muted-foreground">Timestamp:</span>{" "}
                  <span className="font-mono">{formatDate(selectedSystemLog.timestamp)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Source Context:</span>{" "}
                  <span className="font-mono">{selectedSystemLog.sourceContext || "System"}</span>
                </div>
                {selectedSystemLog.traceId ? (
                  <div>
                    <span className="text-muted-foreground">Trace ID:</span>{" "}
                    <span className="font-mono">{selectedSystemLog.traceId}</span>
                  </div>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Event Message</label>
                <p className="mt-1 rounded-lg border bg-muted/20 p-3 font-mono text-sm break-words">
                  {selectedSystemLog.message}
                </p>
              </div>

              {selectedSystemLog.exception ? (
                <div>
                  <label className="text-xs font-semibold uppercase text-rose-500">Exception Stack Trace</label>
                  <pre className="mt-1 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs font-mono text-rose-600 dark:text-rose-400 overflow-x-auto max-h-64">
                    {selectedSystemLog.exception}
                  </pre>
                </div>
              ) : null}

              {selectedSystemLog.properties ? (
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Log Properties</label>
                  <pre className="mt-1 rounded-lg border bg-muted/30 p-3 text-xs font-mono overflow-x-auto max-h-48">
                    {selectedSystemLog.properties}
                  </pre>
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setSelectedSystemLog(null)}>Close</Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ========================================================= */}
      {/* CLIENT ERROR INSPECTION MODAL                             */}
      {/* ========================================================= */}
      {selectedClientError ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Client Error Inspection</h3>
                <p className="text-xs text-muted-foreground">Severity: {selectedClientError.severity}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedClientError(null)}
                className="h-8 w-8 p-0"
              >
                ✕
              </Button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-2">
                <div>
                  <span className="text-muted-foreground">Timestamp:</span>{" "}
                  <span className="font-mono">{formatDate(selectedClientError.timestamp)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">URL:</span>{" "}
                  <span className="font-mono break-all">{selectedClientError.url || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Component / Source:</span>{" "}
                  <span className="font-mono">{selectedClientError.component || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">User / IP:</span>{" "}
                  <span>{selectedClientError.userEmail || selectedClientError.ipAddress || "Guest"}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Error Message</label>
                <p className="mt-1 rounded-lg border bg-muted/20 p-3 font-mono text-sm break-words">
                  {selectedClientError.message}
                </p>
              </div>

              {selectedClientError.stack ? (
                <div>
                  <label className="text-xs font-semibold uppercase text-rose-500">Client Stack Trace</label>
                  <pre className="mt-1 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs font-mono text-rose-600 dark:text-rose-400 overflow-x-auto max-h-64">
                    {selectedClientError.stack}
                  </pre>
                </div>
              ) : null}

              {selectedClientError.userAgent ? (
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Browser / User Agent</label>
                  <p className="mt-1 font-mono text-xs text-muted-foreground break-all rounded-lg border bg-muted/20 p-2">
                    {selectedClientError.userAgent}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setSelectedClientError(null)}>Close</Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ========================================================= */}
      {/* MANUAL RETENTION CLEANUP CONFIRMATION MODAL               */}
      {/* ========================================================= */}
      <ConfirmModal
        isOpen={cleanupModalOpen}
        onClose={() => setCleanupModalOpen(false)}
        onConfirm={handleManualCleanup}
        title="Execute Log Retention Cleanup?"
        description="This will manually trigger the backend cleanup worker to purge Audit Logs older than 60 days, and Serilog System Logs and Client Error Logs older than 30 days. Do you wish to continue?"
        confirmText="Run Cleanup"
        cancelText="Cancel"
        isDestructive={true}
        isLoading={isCleaning}
      />
    </div>
  );
}
