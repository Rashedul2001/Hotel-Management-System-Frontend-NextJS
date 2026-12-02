"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useReactToPrint } from "react-to-print";
import {
  CreditCard,
  DollarSign,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  addFolioCharge,
  getBillingSummary,
  getFolioByBooking,
  getFolios,
  recordFolioPayment,
  removeFolioCharge,
  type BillingSummaryStats,
  type FolioDetail,
  type FolioSummaryRow,
} from "@/lib/billing-api";
import { formatBDT } from "@/lib/dashboard-api";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";
import { PrintBrandHeader } from "@/components/shared/print-brand-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

type ChargeFormValues = {
  description: string;
  category: string;
  quantity: string;
  unitPrice: string;
};

type FolioPaymentFormValues = {
  transactionType: "Payment" | "Deposit" | "Refund";
  paymentMethod: string;
  amount: string;
  notes: string;
};

const FOLIO_CHARGE_CATEGORY_OPTIONS = [
  { value: "Incidental", label: "Incidental" },
  { value: "Minibar", label: "Minibar" },
  { value: "Laundry", label: "Laundry" },
  { value: "ExtraBed", label: "Extra Bed" },
  { value: "LateCheckout", label: "Late Checkout" },
  { value: "Transport", label: "Transport" },
  { value: "Discount", label: "Discount (-)" },
];

const FOLIO_TXN_TYPE_OPTIONS = [
  { value: "Payment", label: "Payment" },
  { value: "Deposit", label: "Advance Deposit" },
  { value: "Refund", label: "Refund" },
];

const FOLIO_PAYMENT_METHOD_OPTIONS = [
  { value: "Cash", label: "Cash" },
  { value: "Credit Card", label: "Credit Card" },
  { value: "BankTransfer", label: "Bank Transfer" },
  { value: "MobileBanking", label: "Mobile Banking" },
];

export function BillingFoliosView({
  outstandingOnly = false,
  title = "Guest Folios & Invoices",
  subtitle = "Manage room charges, in-room dining postings, incidental fees, deposits, settlements, refunds, and printable guest invoices.",
}: {
  outstandingOnly?: boolean;
  title?: string;
  subtitle?: string;
}) {
  const [folios, setFolios] = useState<FolioSummaryRow[]>([]);
  const [summary, setSummary] = useState<BillingSummaryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [detail, setDetail] = useState<FolioDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [submittingCharge, setSubmittingCharge] = useState(false);
  const [submittingPay, setSubmittingPay] = useState(false);

  const chargeForm = useForm<ChargeFormValues>({
    defaultValues: {
      description: "",
      category: "Incidental",
      quantity: "1",
      unitPrice: "",
    },
  });

  const paymentForm = useForm<FolioPaymentFormValues>({
    defaultValues: {
      transactionType: "Payment",
      paymentMethod: "Cash",
      amount: "",
      notes: "",
    },
  });

  const invoicePrintRef = useRef<HTMLDivElement>(null);
  const triggerInvoicePrint = useReactToPrint({
    contentRef: invoicePrintRef,
    documentTitle: detail ? `Invoice-${detail.confirmationNumber}` : "Velora-Guest-Folio",
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [rows, stats] = await Promise.all([
        getFolios({
          search: search || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          outstandingOnly,
        }),
        getBillingSummary(),
      ]);
      setFolios(rows);
      setSummary(stats);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load billing folios");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, outstandingOnly]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    getHotelInfo()
      .then((info) => setHotelInfo(info))
      .catch(() => {});
    return () => window.clearTimeout(t);
  }, [loadData]);

  const openFolio = async (bookingId: string) => {
    try {
      setDetailLoading(true);
      const folio = await getFolioByBooking(bookingId);
      setDetail(folio);
      paymentForm.setValue(
        "amount",
        folio.summary.balanceDue > 0 ? String(folio.summary.balanceDue) : ""
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to load folio details");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddCharge = async (values: ChargeFormValues) => {
    if (!detail || !values.description.trim() || !Number(values.unitPrice)) return;
    try {
      setSubmittingCharge(true);
      await addFolioCharge(detail.bookingId, {
        description: values.description.trim(),
        category: values.category,
        quantity: Math.max(1, Number(values.quantity) || 1),
        unitPrice: Number(values.unitPrice),
      });
      toast.success("Charge posted to guest folio.");
      chargeForm.reset({
        description: "",
        category: values.category,
        quantity: "1",
        unitPrice: "",
      });
      await Promise.all([openFolio(detail.bookingId), loadData()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to add charge");
    } finally {
      setSubmittingCharge(false);
    }
  };

  const handleRemoveCharge = async (chargeId: string) => {
    if (!detail) return;
    try {
      await removeFolioCharge(chargeId);
      toast.success("Manual charge removed.");
      await Promise.all([openFolio(detail.bookingId), loadData()]);
    } catch {
      toast.error("Failed to remove charge.");
    }
  };

  const handleRecordPayment = async (values: FolioPaymentFormValues) => {
    if (!detail || Number(values.amount) <= 0) {
      toast.error("Amount must be greater than zero.");
      return;
    }
    try {
      setSubmittingPay(true);
      await recordFolioPayment(detail.bookingId, {
        transactionType: values.transactionType,
        paymentMethod: values.paymentMethod,
        amount: Number(values.amount),
        notes: values.notes.trim() || undefined,
      });
      toast.success(`${values.transactionType} recorded on folio!`);
      paymentForm.setValue("notes", "");
      await Promise.all([openFolio(detail.bookingId), loadData()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to record transaction");
    } finally {
      setSubmittingPay(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <FileText className="h-4 w-4" /> Guest Billing &amp; Accounting
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Total Billed Charges</span>
          <p className="text-2xl font-black text-foreground mt-1">{formatBDT(summary?.totalCharges || 0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Net Collected</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatBDT(summary?.netCollected || 0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Outstanding Balances</span>
          <p className="text-2xl font-black text-amber-600 mt-1">{formatBDT(summary?.totalOutstanding || 0)}</p>
          <span className="text-[11px] text-muted-foreground">{summary?.openFolios || 0} open folios</span>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Refunds Issued</span>
          <p className="text-2xl font-black text-rose-600 mt-1">{formatBDT(summary?.totalRefunds || 0)}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card border border-border rounded-2xl p-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search guest name, confirmation #, room #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-xl text-xs"
          />
        </div>

        {!outstandingOnly && (
          <Tabs value={statusFilter} onValueChange={setStatusFilter}>
            <TabsList className="h-auto bg-transparent p-0 flex flex-wrap gap-1.5">
              {["all", "Paid", "Partial", "Unpaid", "Refunded"].map((st) => (
                <TabsTrigger
                  key={st}
                  value={st}
                  className="h-auto flex-none px-3 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
                >
                  {st === "all" ? "All Folios" : st}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Folio Ref</th>
              <th className="py-3 px-4">Guest &amp; Room</th>
              <th className="py-3 px-4">Stay Dates</th>
              <th className="py-3 px-4">Total Billed</th>
              <th className="py-3 px-4">Net Paid</th>
              <th className="py-3 px-4">Balance Due</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Manage Folio</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-muted-foreground">Loading folios...</td>
              </tr>
            ) : folios.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-muted-foreground">No folios match your criteria.</td>
              </tr>
            ) : (
              folios.map((f) => (
                <tr key={f.bookingId} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3.5 px-4">
                    <span className="font-mono font-bold text-foreground block">{f.confirmationNumber}</span>
                    <span className="text-[10px] text-muted-foreground">{f.bookingSource}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-foreground block">{f.guestName}</span>
                    <span className="text-[11px] text-muted-foreground">
                      Room #{f.roomNumber} ({f.roomCategory})
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground">
                    {f.checkInDate} &rarr; {f.checkOutDate}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-foreground">{formatBDT(f.totalCharges)}</td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-600">{formatBDT(f.netPaid)}</td>
                  <td className="py-3.5 px-4 font-bold text-amber-600">{formatBDT(f.balanceDue)}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        f.paymentStatus === "Paid"
                          ? "bg-emerald-500/15 text-emerald-600"
                          : f.paymentStatus === "Partial"
                            ? "bg-blue-500/15 text-blue-600"
                            : f.paymentStatus === "Refunded"
                              ? "bg-rose-500/15 text-rose-600"
                              : "bg-amber-500/15 text-amber-600"
                      }`}
                    >
                      {f.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Button size="sm" variant="outline" onClick={() => openFolio(f.bookingId)} className="rounded-xl text-xs gap-1">
                      <DollarSign className="w-3.5 h-3.5" /> Open Folio
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(detail)} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl">
          <DialogHeader className="flex flex-row items-center justify-between">
            <DialogTitle>
              Folio {detail?.confirmationNumber} — {detail?.guestName} (Room #{detail?.roomNumber})
            </DialogTitle>
            {detail && (
              <Button size="sm" variant="outline" onClick={() => triggerInvoicePrint()} className="rounded-xl gap-1.5 mr-6">
                <Printer className="w-3.5 h-3.5" /> Print Invoice
              </Button>
            )}
          </DialogHeader>

          {detailLoading || !detail ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : (
            <div className="space-y-5 text-xs pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-muted/40 border border-border">
                <div>
                  <span className="text-muted-foreground block">Total Billed</span>
                  <span className="font-bold text-sm">{formatBDT(detail.summary.totalCharges)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Collected</span>
                  <span className="font-bold text-sm text-emerald-600">{formatBDT(detail.summary.totalPaid)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Refunded</span>
                  <span className="font-bold text-sm text-rose-600">{formatBDT(detail.summary.totalRefunded)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Balance Due</span>
                  <span className="font-black text-sm text-amber-600">{formatBDT(detail.summary.balanceDue)}</span>
                </div>
              </div>

              {/* Itemized Charges */}
              <div className="space-y-2">
                <h4 className="font-bold text-foreground">Itemized Charges</h4>
                <div className="rounded-xl border border-border overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-muted/40 text-[10px] uppercase text-muted-foreground">
                      <tr>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Description</th>
                        <th className="p-2.5">Qty × Rate</th>
                        <th className="p-2.5 text-right">Amount</th>
                        <th className="p-2.5 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {detail.charges.map((ch) => (
                        <tr key={ch.id}>
                          <td className="p-2.5 font-medium">{ch.category}</td>
                          <td className="p-2.5">{ch.description}</td>
                          <td className="p-2.5 text-muted-foreground">
                            {ch.quantity} × {formatBDT(ch.unitPrice)}
                          </td>
                          <td className={`p-2.5 text-right font-bold ${ch.amount < 0 ? "text-emerald-600" : ""}`}>
                            {formatBDT(ch.amount)}
                          </td>
                          <td className="p-2.5 text-right">
                            {ch.removable && (
                              <button
                                type="button"
                                onClick={() => handleRemoveCharge(ch.id)}
                                className="text-destructive hover:opacity-80"
                                title="Remove charge"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Post Incidental / Discount */}
                <form
                  onSubmit={chargeForm.handleSubmit(handleAddCharge)}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2"
                >
                  <Input
                    required
                    placeholder="Charge / Discount description..."
                    {...chargeForm.register("description", { required: true })}
                    className="sm:col-span-2 h-8 text-xs"
                  />
                  <Controller
                    control={chargeForm.control}
                    name="category"
                    render={({ field }) => (
                      <AppSelect
                        value={field.value}
                        onValueChange={field.onChange}
                        options={FOLIO_CHARGE_CATEGORY_OPTIONS}
                        className="h-8 rounded-md px-2 text-xs"
                      />
                    )}
                  />
                  <div className="flex gap-1">
                    <Input
                      type="number"
                      min={1}
                      placeholder="Qty"
                      {...chargeForm.register("quantity")}
                      className="w-14 h-8 text-xs"
                    />
                    <Input
                      type="number"
                      required
                      placeholder="Unit ৳"
                      {...chargeForm.register("unitPrice", { required: true })}
                      className="h-8 text-xs"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={submittingCharge} className="h-8 text-xs gap-1">
                    <Plus className="w-3 h-3" /> Post Charge
                  </Button>
                </form>
              </div>

              {/* Payments & Refunds */}
              <div className="space-y-2 pt-2 border-t border-border">
                <h4 className="font-bold text-foreground flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-primary" /> Payments, Deposits &amp; Refunds
                </h4>
                {detail.payments.length > 0 && (
                  <div className="space-y-1.5">
                    {detail.payments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 border border-border">
                        <div>
                          <span className="font-bold text-foreground">{p.transactionType}</span> via{" "}
                          <span className="font-medium">{p.paymentMethod}</span>
                          {p.referenceNumber && <span className="ml-2 font-mono text-[10px] text-muted-foreground">({p.referenceNumber})</span>}
                          {p.notes && <p className="text-[11px] text-muted-foreground">{p.notes}</p>}
                        </div>
                        <span className={`font-bold ${p.transactionType === "Refund" ? "text-rose-600" : "text-emerald-600"}`}>
                          {p.transactionType === "Refund" ? "-" : "+"}
                          {formatBDT(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={paymentForm.handleSubmit(handleRecordPayment)}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2"
                >
                  <Controller
                    control={paymentForm.control}
                    name="transactionType"
                    render={({ field }) => (
                      <AppSelect
                        value={field.value}
                        onValueChange={(v) => field.onChange(v as "Payment" | "Deposit" | "Refund")}
                        options={FOLIO_TXN_TYPE_OPTIONS}
                        className="h-8 rounded-md px-2 text-xs"
                      />
                    )}
                  />
                  <Controller
                    control={paymentForm.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <AppSelect
                        value={field.value}
                        onValueChange={field.onChange}
                        options={FOLIO_PAYMENT_METHOD_OPTIONS}
                        className="h-8 rounded-md px-2 text-xs"
                      />
                    )}
                  />
                  <Input
                    type="number"
                    required
                    min={1}
                    step="any"
                    placeholder="Amount (BDT)"
                    {...paymentForm.register("amount", { required: true })}
                    className="h-8 text-xs"
                  />
                  <Input
                    placeholder="Remarks / Ref..."
                    {...paymentForm.register("notes")}
                    className="h-8 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={submittingPay} className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
                    {submittingPay ? "Saving..." : "Record Entry"}
                  </Button>
                </form>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Printable Invoice Template */}
      <div className="hidden">
        {detail && (
          <div ref={invoicePrintRef} className="p-8 bg-white text-slate-900 font-sans max-w-2xl mx-auto">
            <PrintBrandHeader
              hotelName={hotelInfo.hotelName}
              subtitle="Hotels & Suites"
              contactLine={`${hotelInfo.address} • ${hotelInfo.email}`}
              className="mb-6"
              rightContent={
                <div className="text-xs">
                  <p className="font-bold uppercase tracking-widest text-sm text-slate-900">
                    Tax Invoice &amp; Guest Folio
                  </p>
                  <p className="font-mono mt-1">Ref: {detail.confirmationNumber}</p>
                  <p>Date: {new Date().toLocaleDateString()}</p>
                </div>
              }
            />

            <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <p className="font-bold uppercase text-[10px] text-slate-500">Guest Details</p>
                <p className="font-bold text-sm">{detail.guestName}</p>
                <p>{detail.guestEmail}</p>
                <p>{detail.guestPhone}</p>
              </div>
              <div className="text-right">
                <p className="font-bold uppercase text-[10px] text-slate-500">Stay Details</p>
                <p className="font-bold">Room #{detail.roomNumber} ({detail.roomCategory})</p>
                <p>{detail.checkInDate} to {detail.checkOutDate} ({detail.nights} nights)</p>
                <p>Status: {detail.summary.paymentStatus}</p>
              </div>
            </div>

            <table className="w-full text-xs border-collapse mb-6">
              <thead>
                <tr className="border-b-2 border-slate-800 text-left">
                  <th className="py-2">Description</th>
                  <th className="py-2">Category</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {detail.charges.map((ch) => (
                  <tr key={ch.id} className="border-b border-slate-200">
                    <td className="py-2">{ch.description}</td>
                    <td className="py-2 text-slate-500">{ch.category}</td>
                    <td className="py-2 text-right">{ch.quantity}</td>
                    <td className="py-2 text-right font-semibold">৳{ch.amount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto max-w-xs space-y-1.5 text-xs border-t-2 border-slate-900 pt-3">
              <div className="flex justify-between">
                <span>Total Billed Charges:</span>
                <span className="font-bold">৳{detail.summary.totalCharges.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Payments &amp; Deposits:</span>
                <span>৳{detail.summary.totalPaid.toLocaleString()}</span>
              </div>
              {detail.summary.totalRefunded > 0 && (
                <div className="flex justify-between">
                  <span>Refunds Issued:</span>
                  <span>-৳{detail.summary.totalRefunded.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black border-t border-slate-300 pt-2">
                <span>Balance Due:</span>
                <span>৳{detail.summary.balanceDue.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
