"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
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
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

type FundRequestFormValues = {
  title: string;
  category: string;
  amount: string;
  description: string;
};

type RejectFundFormValues = {
  reason: string;
};

const FUND_CATEGORY_OPTIONS = [
  { value: "InventoryPurchase", label: "Inventory Purchase" },
  { value: "KitchenSupplies", label: "Kitchen Supplies" },
  { value: "HousekeepingSupplies", label: "Housekeeping Supplies" },
  { value: "Maintenance", label: "Maintenance Parts" },
  { value: "Operations", label: "General Operations" },
];

export default function FundRequestsPage() {
  const { user } = useAuth();
  const roles = user?.roles ?? [];
  const canApproveDisburse = isAdminRole(roles) || roles.includes(ROLES.FINANCE_MANAGER);

  const [requests, setRequests] = useState<FundRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<FundRequestItem | null>(null);

  const createForm = useForm<FundRequestFormValues>({
    defaultValues: {
      title: "",
      category: "InventoryPurchase",
      amount: "",
      description: "",
    },
  });

  const rejectForm = useForm<RejectFundFormValues>({
    defaultValues: {
      reason: "",
    },
  });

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

  const handleSubmitRequest = async (values: FundRequestFormValues) => {
    try {
      await createFundRequest({
        title: values.title,
        category: values.category,
        amount: Number(values.amount),
        description: values.description || undefined,
      });
      toast.success("Fund request submitted to Finance!");
      setCreateOpen(false);
      createForm.reset({
        title: "",
        category: "InventoryPurchase",
        amount: "",
        description: "",
      });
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

  const handleReject = async (values: RejectFundFormValues) => {
    if (!rejectTarget) return;
    try {
      await reviewFundRequest(rejectTarget.id, { action: "Reject", notes: values.reason });
      toast.success("Request rejected.");
      setRejectTarget(null);
      rejectForm.reset({ reason: "" });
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

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList className="h-auto bg-transparent p-0 flex gap-1.5 flex-wrap">
          {["all", "Pending", "Disbursed", "Rejected"].map((st) => (
            <TabsTrigger
              key={st}
              value={st}
              className="h-auto flex-none px-3 py-1.5 rounded-xl text-xs font-semibold bg-card border border-border! text-muted-foreground data-active:bg-primary data-active:text-primary-foreground data-active:border-primary! dark:data-active:bg-primary dark:data-active:text-primary-foreground"
            >
              {st === "all" ? "All Requests" : st}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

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
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        rejectForm.reset({ reason: "" });
                        setRejectTarget(r);
                      }}
                      className="rounded-xl text-xs text-destructive"
                    >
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
          <form onSubmit={createForm.handleSubmit(handleSubmitRequest)} className="space-y-3 text-xs pt-2">
            <Input
              required
              placeholder="Request Title (e.g. Fresh Seafood Restock)"
              {...createForm.register("title", { required: true })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Controller
                control={createForm.control}
                name="category"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={FUND_CATEGORY_OPTIONS}
                    className="h-9 rounded-md px-3 text-xs"
                  />
                )}
              />
              <Input
                type="number"
                min={1}
                required
                placeholder="Amount (BDT)"
                {...createForm.register("amount", { required: true })}
              />
            </div>
            <Textarea
              rows={3}
              placeholder="Justification, supplier quotes, and item list..."
              {...createForm.register("description")}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createForm.formState.isSubmitting}>Submit to Finance</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Reject Fund Request: {rejectTarget?.requestCode}</DialogTitle></DialogHeader>
          <form onSubmit={rejectForm.handleSubmit(handleReject)} className="space-y-3 text-xs pt-2">
            <Textarea
              required
              rows={3}
              placeholder="Provide reason for rejection..."
              {...rejectForm.register("reason", { required: true })}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={rejectForm.formState.isSubmitting}>Confirm Reject</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
