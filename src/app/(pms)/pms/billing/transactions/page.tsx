"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeftRight, RefreshCw } from "lucide-react";
import { getBillingTransactions, type BillingTransactionItem } from "@/lib/billing-api";
import { formatBDT } from "@/lib/dashboard-api";
import { formatBdDateTime } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function BillingTransactionsPage() {
  const [rows, setRows] = useState<BillingTransactionItem[]>([]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadTxns = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getBillingTransactions({ type: typeFilter });
      setRows(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    void loadTxns();
  }, [loadTxns]);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <ArrowLeftRight className="h-4 w-4" /> Guest Payment Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Transactions, Deposits &amp; Refunds
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Complete audit history of all folio payments, security deposits, and issued refunds.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadTxns} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="flex gap-2">
        {["all", "Payment", "Deposit", "Refund"].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              typeFilter === t ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground"
            }`}
          >
            {t === "all" ? "All Types" : t}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Reference #</th>
              <th className="py-3 px-4">Folio / Guest</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground">Loading ledger...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground">No folio transactions found.</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-3.5 px-4 font-mono font-bold">{r.referenceNumber || "—"}</td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-foreground block">{r.guestName}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {r.confirmationNumber} • Room #{r.roomNumber}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold">{r.transactionType}</td>
                  <td className="py-3.5 px-4">{r.paymentMethod}</td>
                  <td className={`py-3.5 px-4 font-bold ${r.transactionType === "Refund" ? "text-rose-600" : "text-emerald-600"}`}>
                    {r.transactionType === "Refund" ? "-" : "+"}
                    {formatBDT(r.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground">{formatBdDateTime(r.paidAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
