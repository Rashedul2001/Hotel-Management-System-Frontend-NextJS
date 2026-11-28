import { apiFetch } from "@/lib/api";

export interface FolioSummaryRow {
  bookingId: string;
  confirmationNumber: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomNumber: number;
  roomName: string;
  roomCategory: string;
  checkInDate: string;
  checkOutDate: string;
  bookingStatus: string;
  bookingSource: string;
  roomCharges: number;
  incidentalCharges: number;
  roomServiceCharges: number;
  discounts: number;
  totalCharges: number;
  totalPaid: number;
  totalRefunded: number;
  netPaid: number;
  balanceDue: number;
  paymentStatus: "Paid" | "Partial" | "Unpaid" | "Refunded" | string;
  updatedAt: string;
}

export interface FolioDetail {
  bookingId: string;
  confirmationNumber: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomNumber: number;
  roomName: string;
  roomCategory: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  bookingStatus: string;
  bookingSource: string;
  summary: {
    roomCharges: number;
    incidentalCharges: number;
    roomServiceCharges: number;
    discounts: number;
    totalCharges: number;
    totalPaid: number;
    totalRefunded: number;
    netPaid: number;
    balanceDue: number;
    paymentStatus: string;
  };
  charges: Array<{
    id: string;
    source: string;
    removable: boolean;
    category: string;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    date: string;
  }>;
  payments: Array<{
    id: string;
    transactionType: "Payment" | "Deposit" | "Refund" | string;
    paymentMethod: string;
    amount: number;
    referenceNumber?: string | null;
    notes?: string | null;
    paidAt: string;
  }>;
}

export interface BillingTransactionItem {
  id: string;
  bookingId: string;
  confirmationNumber: string;
  guestName: string;
  roomNumber: number;
  transactionType: string;
  paymentMethod: string;
  amount: number;
  referenceNumber?: string | null;
  notes?: string | null;
  paidAt: string;
}

export interface BillingSummaryStats {
  totalCharges: number;
  totalCollected: number;
  totalRefunds: number;
  netCollected: number;
  totalOutstanding: number;
  openFolios: number;
  paidFolios: number;
  todayCollected: number;
}

export async function getFolios(params?: {
  search?: string;
  status?: string;
  outstandingOnly?: boolean;
}): Promise<FolioSummaryRow[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  if (params?.outstandingOnly) qs.set("outstandingOnly", "true");
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/billing/folios${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load folios");
  return res.json();
}

export async function getFolioByBooking(bookingId: string): Promise<FolioDetail> {
  const res = await apiFetch(`/api/billing/folios/${bookingId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load folio details");
  return res.json();
}

export async function addFolioCharge(
  bookingId: string,
  input: {
    description: string;
    category: string;
    quantity: number;
    unitPrice: number;
  }
): Promise<void> {
  const res = await apiFetch(`/api/billing/folios/${bookingId}/charges`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to add folio charge");
  }
}

export async function removeFolioCharge(chargeId: string): Promise<void> {
  const res = await apiFetch(`/api/billing/charges/${chargeId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to remove folio charge");
}

export async function recordFolioPayment(
  bookingId: string,
  input: {
    transactionType: "Payment" | "Deposit" | "Refund";
    paymentMethod: string;
    amount: number;
    referenceNumber?: string;
    notes?: string;
  }
): Promise<void> {
  const res = await apiFetch(`/api/billing/folios/${bookingId}/payments`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to record folio transaction");
  }
}

export async function getBillingTransactions(params?: {
  type?: string;
  method?: string;
}): Promise<BillingTransactionItem[]> {
  const qs = new URLSearchParams();
  if (params?.type && params.type !== "all") qs.set("type", params.type);
  if (params?.method && params.method !== "all") qs.set("method", params.method);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/billing/transactions${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load transactions");
  return res.json();
}

export async function getBillingSummary(): Promise<BillingSummaryStats> {
  const res = await apiFetch("/api/billing/summary", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load billing summary");
  return res.json();
}
