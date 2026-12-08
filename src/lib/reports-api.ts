import { apiFetch } from "@/lib/api";

export interface RevenueReportDto {
  range: { from: string; to: string; days: number };
  kpis: {
    totalRevenue: number;
    roomRevenue: number;
    diningRevenue: number;
    otherIncome: number;
    totalExpenses: number;
    payrollExpenses: number;
    fundDisbursements: number;
    netProfit: number;
    occupiedRoomNights: number;
    availableRoomNights: number;
    occupancyRate: number;
    adr: number;
    revPar: number;
    folioTransactionsCount: number;
  };
  categoryRevenue: Array<{ category: string; bookings: number; revenue: number }>;
  dailySeries: Array<{ date: string; income: number; expense: number; net: number }>;
}

export interface OperationsReportDto {
  range: { from: string; to: string };
  reservations: {
    total: number;
    byStatus: Array<{ status: string; count: number }>;
    bySource: Array<{ source: string; count: number }>;
  };
  housekeeping: { total: number; clean: number; pending: number };
  maintenance: { total: number; resolved: number; open: number };
  inventory: {
    totalItems: number;
    lowStock: number;
    totalValue: number;
    byDepartment: Array<{
      department: string;
      items: number;
      lowStock: number;
      value: number;
    }>;
  };
  finance: {
    fundRequestsCount: number;
    fundRequestsDisbursed: number;
    payrollDisbursed: number;
    payrollCount: number;
  };
}

export async function getRevenueReport(from?: string, to?: string): Promise<RevenueReportDto> {
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/reports/revenue${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load revenue report");
  return res.json();
}

export async function getOperationsReport(from?: string, to?: string): Promise<OperationsReportDto> {
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/reports/operations${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load operations report");
  return res.json();
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const escape = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
