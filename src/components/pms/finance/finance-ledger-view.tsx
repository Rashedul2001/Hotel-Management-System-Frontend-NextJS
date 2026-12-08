"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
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
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { toast } from "sonner";

type LedgerFormValues = {
  type: "Income" | "Expense";
  category: string;
  title: string;
  description: string;
  amount: string;
  paymentMethod: string;
};

const LEDGER_TYPE_OPTIONS = [
  { value: "Expense", label: "Expense (-)" },
  { value: "Income", label: "Income (+)" },
];

const LEDGER_CATEGORY_OPTIONS = [
  { value: "Utility", label: "Utilities & Energy" },
  { value: "Maintenance", label: "Maintenance & Repairs" },
  { value: "InventoryPurchase", label: "Inventory & Supplies" },
  { value: "ManualIncome", label: "Event / Other Income" },
  { value: "RoomBooking", label: "Room Revenue Adjustment" },
  { value: "Other", label: "Other" },
];

const LEDGER_PAYMENT_METHOD_OPTIONS = [
  { value: "Cash", label: "Cash" },
  { value: "BankTransfer", label: "Bank Transfer" },
  { value: "Card", label: "Card" },
  { value: "MobileBanking", label: "Mobile Banking" },
];

export function FinanceLedgerView({ showHeader = true }: { showHeader?: boolean }) {
  const [rows, setRows] = useState<FinanceTransactionItem[]>([]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FinanceTransactionItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const ledgerForm = useForm<LedgerFormValues>({
    defaultValues: {
      type: "Expense",
      category: "Utility",
      title: "",
      description: "",
      amount: "",
      paymentMethod: "BankTransfer",
    },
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

  const handleSave = async (values: LedgerFormValues) => {
    try {
      await createFinanceTransaction({
        type: values.type,
        category: values.category,
        title: values.title,
        description: values.description || undefined,
        amount: Number(values.amount),
        paymentMethod: values.paymentMethod,
      });
      toast.success(`${values.type} entry recorded in ledger!`);
      setModalOpen(false);
      ledgerForm.reset({
        ...values,
        title: "",
        description: "",
        amount: "",
      });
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
          <Tabs value={typeFilter} onValueChange={setTypeFilter}>
            <TabsList className="h-auto bg-transparent p-0 flex items-center gap-2">
              {["all", "Income", "Expense"].map((t) => (
                <TabsTrigger
                  key={t}
                  value={t}
                  className="h-auto flex-none px-3 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
                >
                  {t === "all" ? "All Entries" : t}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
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
                      <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(tx)} className="h-8 w-8 p-0 text-destructive" title="Delete transaction entry">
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
          <form onSubmit={ledgerForm.handleSubmit(handleSave)} className="space-y-3 text-xs pt-2">
            <div className="grid grid-cols-2 gap-3">
              <Controller
                control={ledgerForm.control}
                name="type"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={(v) => field.onChange(v as "Income" | "Expense")}
                    options={LEDGER_TYPE_OPTIONS}
                    className="h-9 rounded-md px-3 text-xs"
                  />
                )}
              />
              <Controller
                control={ledgerForm.control}
                name="category"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={LEDGER_CATEGORY_OPTIONS}
                    className="h-9 rounded-md px-3 text-xs"
                  />
                )}
              />
            </div>
            <Input
              required
              placeholder="Title (e.g. Monthly Electricity Bill)"
              {...ledgerForm.register("title", { required: true })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                step="any"
                min={1}
                required
                placeholder="Amount (BDT)"
                {...ledgerForm.register("amount", { required: true })}
              />
              <Controller
                control={ledgerForm.control}
                name="paymentMethod"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={LEDGER_PAYMENT_METHOD_OPTIONS}
                    className="h-9 rounded-md px-3 text-xs"
                  />
                )}
              />
            </div>
            <Textarea
              rows={2}
              placeholder="Voucher / Invoice notes..."
              {...ledgerForm.register("description")}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={ledgerForm.formState.isSubmitting}>Save Transaction</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        isLoading={deleting}
        title="Delete Ledger Entry"
        description="Are you sure you want to remove this manual finance ledger transaction?"
        itemName={deleteTarget?.title}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            setDeleting(true);
            await deleteFinanceTransaction(deleteTarget.id);
            toast.success("Finance ledger entry deleted.");
            setDeleteTarget(null);
            await loadTxns();
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to delete ledger entry.");
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
