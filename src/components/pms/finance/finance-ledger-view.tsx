"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, RefreshCw, Search, Trash2, Wallet } from "lucide-react";
import {
  createFinanceTransaction,
  deleteFinanceTransaction,
  getFinanceTransactions,
  type FinanceTransactionItem,
} from "@/lib/finance-api";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export function FinanceLedgerView({ showHeader = true }: { showHeader?: boolean }) {
  const [rows, setRows] = useState<FinanceTransactionItem[]>([]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: "Expense" as "Income" | "Expense",
    category: "Utility",
    title: "",
    description: "",
    amount: "",
    paymentMethod: "BankTransfer",
  });

  const loadTxns = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getFinanceTransactions({
        type: typeFilter !== "all" ? typeFilter : undefined,
        search: search || undefined,
      });
      setRows(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load ledger");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadTxns(), 0);
    return () => window.clearTimeout(t);
  }, [loadTxns]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createFinanceTransaction({
        type: form.type,
        category: form.category,
        title: form.title,
        description: form.description || undefined,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
      });
      toast.success(`${form.type} entry recorded in ledger!`);
      setModalOpen(false);
      setForm({ ...form, title: "", description: "", amount: "" });
      await loadTxns();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to record transaction");
    }
  };

  return (
    <div className="space-y-5">
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
              <Wallet className="h-4 w-4" /> General Ledger
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Income &amp; Expense Ledger
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Track room payments, dining income, fund request disbursements, salary payouts, utilities, and operational expenses.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadTxns} disabled={loading} className="rounded-xl gap-1.5">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)} className="rounded-xl gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Record Income / Expense
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card border border-border rounded-2xl p-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search ledger title, category..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 rounded-xl text-xs" />
        </div>
        <div className="flex items-center gap-2">
          {["all", "Income", "Expense"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                typeFilter === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {t === "all" ? "All Entries" : t}
            </button>
          ))}
          {!showHeader && (
            <Button size="sm" onClick={() => setModalOpen(true)} className="rounded-xl gap-1 ml-2">
              <Plus className="w-3.5 h-3.5" /> Add Entry
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Type / Category</th>
              <th className="py-3 px-4">Title &amp; Details</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((tx) => {
              const isInc = tx.type === "Income";
              return (
                <tr key={tx.id} className="hover:bg-muted/30">
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isInc ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-600"
                    }`}>
                      {isInc ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                      {tx.type}
                    </span>
                    <span className="text-[11px] text-muted-foreground block mt-0.5">{tx.category}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-foreground block">{tx.title}</span>
                    {tx.description && <span className="text-[11px] text-muted-foreground">{tx.description}</span>}
                  </td>
                  <td className="py-3.5 px-4">{tx.paymentMethod}</td>
                  <td className={`py-3.5 px-4 font-bold text-sm ${isInc ? "text-emerald-600" : "text-rose-600"}`}>
                    {isInc ? "+" : "-"}{formatBDT(tx.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground">{new Date(tx.transactionDate).toLocaleDateString()}</td>
                  <td className="py-3.5 px-4 text-right">
                    {tx.referenceType === "Manual" && (
                      <Button size="sm" variant="ghost" onClick={() => deleteFinanceTransaction(tx.id).then(loadTxns)} className="h-8 w-8 p-0 text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Record Financial Transaction</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 text-xs pt-2">
            <div className="grid grid-cols-2 gap-3">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "Income" | "Expense" })} className="h-9 rounded-md border border-input bg-background px-3">
                <option value="Expense">Expense (-)</option>
                <option value="Income">Income (+)</option>
              </select>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="h-9 rounded-md border border-input bg-background px-3">
                <option value="Utility">Utilities &amp; Energy</option>
                <option value="Maintenance">Maintenance &amp; Repairs</option>
                <option value="InventoryPurchase">Inventory &amp; Supplies</option>
                <option value="ManualIncome">Event / Other Income</option>
                <option value="RoomBooking">Room Revenue Adjustment</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <Input required placeholder="Title (e.g. Monthly Electricity Bill)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" step="any" min={1} required placeholder="Amount (BDT)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="h-9 rounded-md border border-input bg-background px-3">
                <option value="Cash">Cash</option>
                <option value="BankTransfer">Bank Transfer</option>
                <option value="Card">Card</option>
                <option value="MobileBanking">Mobile Banking</option>
              </select>
            </div>
            <Textarea rows={2} placeholder="Voucher / Invoice notes..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit">Save Transaction</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
