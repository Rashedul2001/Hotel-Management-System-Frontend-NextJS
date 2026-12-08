import { apiFetch } from "@/lib/api";

export interface AuditLogItem {
  id: string;
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  action: string;
  category: string;
  entityName: string;
  entityId?: string | null;
  details?: string | null;
  oldValues?: string | null;
  newValues?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  timestamp: string;
}

export interface AuditLogSummary {
  totalCount: number;
  todayCount: number;
  byCategory: Record<string, number>;
  byAction: Record<string, number>;
}

export interface AuditLogsListResponse {
  total: number;
  page: number;
  limit: number;
  items: AuditLogItem[];
}

export interface AuditLogQueryParams {
  search?: string;
  category?: string;
  action?: string;
  entityName?: string;
  userEmail?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface SystemLogItem {
  id: string;
  timestamp: string;
  logLevel: string;
  message: string;
  sourceContext?: string | null;
  exception?: string | null;
  properties?: string | null;
  traceId?: string | null;
}

export interface SystemLogSummary {
  totalCount: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  byLevel: Record<string, number>;
}

export interface SystemLogsListResponse {
  total: number;
  page: number;
  limit: number;
  items: SystemLogItem[];
}

export interface SystemLogQueryParams {
  search?: string;
  level?: string;
  sourceContext?: string;
  traceId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface ClientErrorLogItem {
  id: string;
  message: string;
  stack?: string | null;
  url?: string | null;
  component?: string | null;
  severity: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  handled: boolean;
  timestamp: string;
}

export interface ClientErrorsListResponse {
  total: number;
  page: number;
  limit: number;
  items: ClientErrorLogItem[];
}

export interface ClientErrorQueryParams {
  search?: string;
  severity?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface CreateClientErrorInput {
  message: string;
  stack?: string;
  url?: string;
  component?: string;
  severity?: string;
}

// =========================================================================
// AUDIT LOGS API CALLS
// =========================================================
export async function getAuditLogs(params: AuditLogQueryParams = {}): Promise<AuditLogsListResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category && params.category !== "All") query.set("category", params.category);
  if (params.action) query.set("action", params.action);
  if (params.entityName) query.set("entityName", params.entityName);
  if (params.userEmail) query.set("userEmail", params.userEmail);
  if (params.startDate) query.set("startDate", params.startDate);
  if (params.endDate) query.set("endDate", params.endDate);
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());

  const res = await apiFetch(`/api/audit-logs?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch audit logs: ${res.statusText}`);
  }
  return res.json();
}

export async function getAuditLogSummary(): Promise<AuditLogSummary> {
  const res = await apiFetch("/api/audit-logs/summary");
  if (!res.ok) {
    throw new Error(`Failed to fetch audit log summary: ${res.statusText}`);
  }
  return res.json();
}

export async function getAuditLogById(id: string): Promise<AuditLogItem> {
  const res = await apiFetch(`/api/audit-logs/${id}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch audit log details: ${res.statusText}`);
  }
  return res.json();
}

// =========================================================================
// SYSTEM LOGS (SERILOG) API CALLS
// =========================================================
export async function getSystemLogs(params: SystemLogQueryParams = {}): Promise<SystemLogsListResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.level && params.level !== "All") query.set("level", params.level);
  if (params.sourceContext) query.set("sourceContext", params.sourceContext);
  if (params.traceId) query.set("traceId", params.traceId);
  if (params.startDate) query.set("startDate", params.startDate);
  if (params.endDate) query.set("endDate", params.endDate);
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());

  const res = await apiFetch(`/api/system-logs?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch system logs: ${res.statusText}`);
  }
  return res.json();
}

export async function getSystemLogSummary(): Promise<SystemLogSummary> {
  const res = await apiFetch("/api/system-logs/summary");
  if (!res.ok) {
    throw new Error(`Failed to fetch system log summary: ${res.statusText}`);
  }
  return res.json();
}

export async function triggerLogCleanup(): Promise<{ message: string; deletedCount: number }> {
  const res = await apiFetch("/api/system-logs/cleanup", {
    method: "POST",
  });
  if (!res.ok) {
    throw new Error(`Failed to trigger cleanup: ${res.statusText}`);
  }
  return res.json();
}

// =========================================================================
// CLIENT ERROR LOGS API CALLS
// =========================================================
export async function getClientErrors(params: ClientErrorQueryParams = {}): Promise<ClientErrorsListResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.severity && params.severity !== "All") query.set("severity", params.severity);
  if (params.startDate) query.set("startDate", params.startDate);
  if (params.endDate) query.set("endDate", params.endDate);
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());

  const res = await apiFetch(`/api/logs/client-errors?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch client error logs: ${res.statusText}`);
  }
  return res.json();
}

export async function getClientErrorSummary(): Promise<{ total: number; criticalLast24Hours?: number }> {
  const res = await apiFetch("/api/logs/client-errors/summary");
  if (!res.ok) {
    throw new Error(`Failed to fetch client error summary: ${res.statusText}`);
  }
  return res.json();
}

export async function reportClientError(payload: CreateClientErrorInput): Promise<{ accepted: boolean; deduplicated?: boolean }> {
  const res = await apiFetch("/api/logs/client-error", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    // Gracefully handle rate limits or bot filter
    return { accepted: false };
  }
  return res.json();
}
