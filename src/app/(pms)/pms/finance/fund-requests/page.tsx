"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, HandCoins, Plus, RefreshCw, XCircle } from "lucide-react";
import {
  createFundRequest,
  getFundRequests,
  reviewFundRequest,
  type FundRequestItem,
} from "@/lib/finance-api";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { isAdminRole } from "@/lib/role-utils";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function FundRequestsPage() {
  const { user } = useAuth();
  const roles = user?.roles ?? [];
  const canApproveDisburse = isAdminRole(roles) || roles.includes(ROLES.FINANCE_MANAGER);

  const [requests, setRequests] = useState<FundRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("InventoryPurchase");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const [rejectTarget, setRejectTarget] = useState<FundRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setRequests(await getFundRequests(statusFilter));
    } catch {
      toast.error("Failed to load fund requests");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadRequests(), 0);
    return () => window.clearTimeout(t);
  }, [loadRequests]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createFundRequest({
        title,
        category,
        amount: Number(amount),
        description: description || undefined,
      });
      toast.success("Fund request submitted to Finance!");
      setCreateOpen(false);
      setTitle("");
      setAmount("");
      setDescription("");
      window.dispatchEvent(new Event("velora:notifications-updated"));
      await loadRequests();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit request");
    }
  };

  const handleDisburse = async (item: FundRequestItem) => {
    try {
      await reviewFundRequest(item.id, { action: "Disburse", paymentMethod: "BankTransfer" });
      toast.success(`Disbursed ${formatBDT(item.amount)} and recorded Finance Expense!`);
      window.dispatchEvent(new Event("velora:notifications-updated"));
      await loadRequests();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to disburse");
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await reviewFundRequest(rejectTarget.id, { action: "Reject", notes: rejectReason });
      toast.success("Request rejected.");
      setRejectTarget(null);
      setRejectReason("");
      window.dispatchEvent(new Event("velora:notifications-updated"));
      await loadRequests();
    } catch {
      toast.error("Failed to reject request.");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <HandCoins className="h-4 w-4" /> Procurement &amp; Treasury Workflow
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Department Fund Requests
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Department managers request procurement funds; Finance reviews and disburses funds directly into the Finance Expense ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadRequests} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="rounded-xl gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Request Money / Budget
          </Button>
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {["all", "Pending", "Disbursed", "Rejected"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              statusFilter === st ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground"
            }`}
          >
            {st === "all" ? "All Requests" : st}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading fund requests...</div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            No fund requests in this view.
          </div>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">{r.requestCode}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted">{r.departmentName}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted">{r.category}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.status === "Disbursed"
                        ? "bg-emerald-500/15 text-emerald-600"
                        : r.status === "Rejected"
                          ? "bg-rose-500/15 text-rose-600"
                          : "bg-amber-500/15 text-amber-600"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-foreground">{r.title}</h3>
                {r.description && <p className="text-xs text-muted-foreground">{r.description}</p>}
                {r.rejectionReason && <p className="text-xs text-rose-600">Reason: {r.rejectionReason}</p>}
                <p className="text-[11px] text-muted-foreground">
                  Requested by <strong>{r.requestedByName}</strong> on {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <span className="text-[10px] text-muted-foreground block">Requested</span>
                  <span className="text-lg font-black text-foreground">{formatBDT(r.amount)}</span>
                </div>

                {canApproveDisburse && (r.status === "Pending" || r.status === "Approved") && (
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={() => handleDisburse(r)} className="rounded-xl text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept &amp; Disburse
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setRejectTarget(r)} className="rounded-xl text-xs text-destructive">
                      <XCircle className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Submit Department Fund Request</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmitRequest} className="space-y-3 text-xs pt-2">
            <Input required placeholder="Request Title (e.g. Fresh Seafood Restock)" value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 rounded-md border border-input bg-background px-3">
                <option value="InventoryPurchase">Inventory Purchase</option>
                <option value="KitchenSupplies">Kitchen Supplies</option>
                <option value="HousekeepingSupplies">Housekeeping Supplies</option>
                <option value="Maintenance">Maintenance Parts</option>
                <option value="Operations">General Operations</option>
              </select>
              <Input type="number" min={1} required placeholder="Amount (BDT)" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <Textarea rows={3} placeholder="Justification, supplier quotes, and item list..." value={description} onChange={(e) => setDescription(e.target.value)} />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Submit to Finance</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Reject Fund Request: {rejectTarget?.requestCode}</DialogTitle></DialogHeader>
          <form onSubmit={handleReject} className="space-y-3 text-xs pt-2">
            <Textarea required rows={3} placeholder="Provide reason for rejection..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button type="submit" variant="destructive">Confirm Reject</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
