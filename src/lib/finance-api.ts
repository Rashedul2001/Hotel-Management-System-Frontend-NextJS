import { apiFetch } from "@/lib/api";

export interface FinanceTransactionItem {
  id: string;
  type: "Income" | "Expense" | string;
  category: string;
  title: string;
  description?: string | null;
  amount: number;
  paymentMethod: string;
  departmentId?: string | null;
  departmentName?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  transactionDate: string;
  createdAt: string;
}

export interface FinanceSummaryDto {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  pendingFundRequestsCount: number;
  pendingFundRequestsAmount: number;
  payrollPaidThisMonth: number;
  currentPeriod: string;
  incomeByCategory: Array<{ category: string; amount: number; count: number }>;
  expenseByCategory: Array<{ category: string; amount: number; count: number }>;
  recentTransactions: FinanceTransactionItem[];
}

export interface FundRequestItem {
  id: string;
  requestCode: string;
  title: string;
  description?: string | null;
  category: string;
  amount: number;
  departmentId?: string | null;
  departmentName: string;
  requestedByUserId: string;
  requestedByName: string;
  status: "Pending" | "Approved" | "Rejected" | "Disbursed" | string;
  rejectionReason?: string | null;
  disbursementNotes?: string | null;
  financeTransactionId?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface PayrollEmployeeRow {
  id: string;
  staffCode: string;
  userId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  departmentName: string;
  designationTitle: string;
  status: string;
  baseSalary: number;
  bonusAllowance: number;
  deductions: number;
  netSalary: number;
  paymentMethod: string;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankRoutingOrBranch?: string | null;
  lastPaidAt?: string | null;
  paidForPeriod: boolean;
  lastPaymentRecord?: {
    id: string;
    bonus: number;
    deductions: number;
    netAmount: number;
    paymentMethod: string;
    paidAt: string;
  } | null;
}

export interface PayrollDataDto {
  payPeriod: string;
  totalMonthlyLiability: number;
  totalPaidThisPeriod: number;
  pendingEmployeesCount: number;
  employees: PayrollEmployeeRow[];
  history: Array<{
    id: string;
    staffMemberId: string;
    staffName: string;
    staffCode: string;
    payPeriod: string;
    baseSalary: number;
    bonus: number;
    deductions: number;
    netAmount: number;
    paymentMethod: string;
    status: string;
    notes?: string | null;
    paidAt: string;
  }>;
}

export async function getFinanceSummary(): Promise<FinanceSummaryDto> {
  const res = await apiFetch("/api/finance/summary", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load finance summary");
  return res.json();
}

export async function getFinanceTransactions(params?: {
  type?: string;
  category?: string;
  search?: string;
}): Promise<FinanceTransactionItem[]> {
  const qs = new URLSearchParams();
  if (params?.type && params.type !== "all") qs.set("type", params.type);
  if (params?.category && params.category !== "all") qs.set("category", params.category);
  if (params?.search) qs.set("search", params.search);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/finance/transactions${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load finance ledger");
  return res.json();
}

export async function createFinanceTransaction(input: {
  type: "Income" | "Expense";
  category: string;
  title: string;
  description?: string;
  amount: number;
  paymentMethod: string;
  departmentId?: string;
  transactionDate?: string;
}): Promise<FinanceTransactionItem> {
  const res = await apiFetch("/api/finance/transactions", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to record transaction");
  }
  return res.json();
}

export async function deleteFinanceTransaction(id: string): Promise<void> {
  const res = await apiFetch(`/api/finance/transactions/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete transaction");
}

export async function getFundRequests(status?: string): Promise<FundRequestItem[]> {
  const suffix = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  const res = await apiFetch(`/api/finance/fund-requests${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load fund requests");
  return res.json();
}

async function readFinanceApiError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as {
      message?: string;
      title?: string;
      errors?: Record<string, string[]>;
    };
    if (body?.message) return body.message;
    if (body?.errors) {
      const details = Object.values(body.errors).flat().filter(Boolean).join(" ");
      if (details) return details;
    }
    if (body?.title) return body.title;
  } catch {
    // Non-JSON response body
  }
  return `${fallback} (HTTP ${res.status})`;
}

export async function createFundRequest(input: {
  title: string;
  description?: string;
  category: string;
  amount: number;
  departmentId?: string;
}): Promise<FundRequestItem> {
  const res = await apiFetch("/api/finance/fund-requests", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(await readFinanceApiError(res, "Failed to submit fund request"));
  }
  return res.json();
}

export async function reviewFundRequest(
  id: string,
  input: { action: "Approve" | "Disburse" | "Reject"; notes?: string; paymentMethod?: string }
): Promise<FundRequestItem> {
  const res = await apiFetch(`/api/finance/fund-requests/${id}/review`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(await readFinanceApiError(res, "Failed to review fund request"));
  }
  return res.json();
}

export async function getPayrollData(payPeriod?: string): Promise<PayrollDataDto> {
  const suffix = payPeriod ? `?payPeriod=${encodeURIComponent(payPeriod)}` : "";
  const res = await apiFetch(`/api/finance/payroll${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error(await readFinanceApiError(res, "Failed to load payroll data"));
  return res.json();
}

export async function payIndividualSalary(input: {
  staffMemberId: string;
  payPeriod: string;
  bonus?: number;
  deductions?: number;
  paymentMethod?: string;
  notes?: string;
}): Promise<{ message?: string }> {
  const res = await apiFetch("/api/finance/payroll/pay-individual", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(await readFinanceApiError(res, "Failed to disburse salary"));
  }
  return res.json().catch(() => ({}));
}

export async function payBulkSalary(input: {
  payPeriod: string;
  staffMemberIds?: string[];
  bonus?: number;
  deductions?: number;
  paymentMethod?: string;
  notes?: string;
}): Promise<{ message: string; paidCount: number; totalDisbursed: number }> {
  const res = await apiFetch("/api/finance/payroll/pay-bulk", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(await readFinanceApiError(res, "Failed to run bulk payroll"));
  }
  return res.json();
}
