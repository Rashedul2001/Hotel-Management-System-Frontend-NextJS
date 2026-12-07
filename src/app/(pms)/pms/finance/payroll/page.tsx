"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { AlertCircle, Banknote, CheckCircle2, RefreshCw, Send, Users } from "lucide-react";
import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";
import {
  getPayrollData,
  payBulkSalary,
  payIndividualSalary,
  type PayrollDataDto,
  type PayrollEmployeeRow,
} from "@/lib/finance-api";
import { formatBDT } from "@/lib/dashboard-api";
import { formatBdDateTime, formatLocalIsoMonth } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { IsoMonthPicker } from "@/components/ui/date-picker";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

type PaySalaryFormValues = {
  bonus: string;
  deductions: string;
  paymentMethod: string;
  notes: string;
};

const PAYROLL_METHOD_OPTIONS = [
  { value: "BankTransfer", label: "Bank Transfer" },
  { value: "Cash", label: "Cash" },
  { value: "MobileBanking", label: "Mobile Banking" },
];

const BULK_METHOD_OPTIONS = [
  { value: "__default__", label: "Use Employee Default Method" },
  ...PAYROLL_METHOD_OPTIONS,
];

function parseNonNegativeAdjustment(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return 0;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export default function PayrollPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER]}>
      <PayrollConsole />
    </RoleGuard>
  );
}

function PayrollConsole() {
  const [payPeriod, setPayPeriod] = useState(() => formatLocalIsoMonth());
  const [data, setData] = useState<PayrollDataDto | null>(null);
  const [tab, setTab] = useState<"employees" | "history">("employees");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningBulk, setRunningBulk] = useState(false);

  const [payingEmp, setPayingEmp] = useState<PayrollEmployeeRow | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const payForm = useForm<PaySalaryFormValues>({
    defaultValues: {
      bonus: "",
      deductions: "",
      paymentMethod: "BankTransfer",
      notes: "",
    },
  });

  const bulkForm = useForm<PaySalaryFormValues>({
    defaultValues: {
      bonus: "",
      deductions: "",
      paymentMethod: "__default__",
      notes: "",
    },
  });

  const watchedBonus = useWatch({ control: payForm.control, name: "bonus" });
  const watchedDeductions = useWatch({ control: payForm.control, name: "deductions" });
  const previewBonus = parseNonNegativeAdjustment(watchedBonus || "") ?? 0;
  const previewDeductions = parseNonNegativeAdjustment(watchedDeductions || "") ?? 0;
  const previewNetPayable = Math.max(
    0,
    (payingEmp?.baseSalary || 0) + previewBonus - previewDeductions
  );

  const watchedBulkBonus = useWatch({ control: bulkForm.control, name: "bonus" });
  const watchedBulkDeductions = useWatch({ control: bulkForm.control, name: "deductions" });
  const previewBulkBonus = parseNonNegativeAdjustment(watchedBulkBonus || "") ?? 0;
  const previewBulkDeductions = parseNonNegativeAdjustment(watchedBulkDeductions || "") ?? 0;

  const loadPayroll = useCallback(async () => {
    try {
      setLoading(true);
      setData(await getPayrollData(payPeriod));
      setSelectedIds([]);
    } catch {
      toast.error("Failed to load payroll data");
    } finally {
      setLoading(false);
    }
  }, [payPeriod]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadPayroll(), 0);
    return () => window.clearTimeout(t);
  }, [loadPayroll]);

  const eligibleEmployees = (data?.employees ?? []).filter(
    (e) => !e.paidForPeriod && e.baseSalary > 0 && e.status !== "Suspended"
  );
  const bulkTargets =
    selectedIds.length > 0
      ? eligibleEmployees.filter((e) => selectedIds.includes(e.id))
      : eligibleEmployees;
  const bulkBaseTotal = bulkTargets.reduce((sum, e) => sum + e.baseSalary, 0);
  const bulkPreviewTotal = bulkTargets.reduce(
    (sum, e) => sum + Math.max(0, e.baseSalary + previewBulkBonus - previewBulkDeductions),
    0
  );

  const openIndividualPay = (emp: PayrollEmployeeRow) => {
    setPayError(null);
    setPayingEmp(emp);
    payForm.reset({
      bonus: "",
      deductions: "",
      paymentMethod: emp.paymentMethod || "BankTransfer",
      notes: "",
    });
  };

  const openBulkPay = () => {
    setBulkError(null);
    bulkForm.reset({
      bonus: "",
      deductions: "",
      paymentMethod: "__default__",
      notes: "",
    });
    setBulkOpen(true);
  };

  const handlePayIndividual = async (values: PaySalaryFormValues) => {
    if (!payingEmp) return;
    setPayError(null);
    const bonus = parseNonNegativeAdjustment(values.bonus);
    const deductions = parseNonNegativeAdjustment(values.deductions);

    if (bonus === null || deductions === null) {
      const msg = "Bonus and deductions must be non-negative numbers.";
      setPayError(msg);
      toast.error(msg);
      return;
    }

    const netPayable = Math.max(0, (payingEmp.baseSalary || 0) + bonus - deductions);
    if (netPayable <= 0) {
      const msg = "Net salary must be greater than zero. Update staff base salary or adjustments first.";
      setPayError(msg);
      toast.error(msg);
      return;
    }

    try {
      const res = await payIndividualSalary({
        staffMemberId: payingEmp.id,
        payPeriod,
        bonus,
        deductions,
        paymentMethod: values.paymentMethod || payingEmp.paymentMethod || "BankTransfer",
        notes: values.notes.trim() || undefined,
      });
      toast.success(res.message || `Salary paid to ${payingEmp.fullName}!`);
      setPayingEmp(null);
      await loadPayroll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to disburse salary";
      setPayError(msg);
      toast.error(msg);
    }
  };

  const handleBulkPayroll = async (values: PaySalaryFormValues) => {
    setBulkError(null);
    if (bulkTargets.length === 0) {
      const msg = `No eligible unpaid staff found for ${payPeriod}.`;
      setBulkError(msg);
      toast.error(msg);
      return;
    }

    const bonus = parseNonNegativeAdjustment(values.bonus);
    const deductions = parseNonNegativeAdjustment(values.deductions);
    if (bonus === null || deductions === null) {
      const msg = "Bonus and deductions must be non-negative numbers.";
      setBulkError(msg);
      toast.error(msg);
      return;
    }

    if (bulkPreviewTotal <= 0) {
      const msg = "Total bulk disbursement must be greater than zero.";
      setBulkError(msg);
      toast.error(msg);
      return;
    }

    try {
      setRunningBulk(true);
      const res = await payBulkSalary({
        payPeriod,
        staffMemberIds: bulkTargets.map((e) => e.id),
        bonus,
        deductions,
        paymentMethod:
          values.paymentMethod && values.paymentMethod !== "__default__"
            ? values.paymentMethod
            : undefined,
        notes: values.notes.trim() || undefined,
      });
      toast.success(res.message);
      setBulkOpen(false);
      await loadPayroll();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Bulk payroll failed";
      setBulkError(msg);
      toast.error(msg);
    } finally {
      setRunningBulk(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allEligibleSelected =
    eligibleEmployees.length > 0 &&
    eligibleEmployees.every((e) => selectedIds.includes(e.id));

  const toggleSelectAll = () => {
    if (allEligibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligibleEmployees.map((e) => e.id));
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <Banknote className="h-4 w-4" /> Compensation &amp; Disbursements
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Staff Payroll Management
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Process individual or bulk monthly salaries. Each payout automatically records an Expense in Finance and notifies staff.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <IsoMonthPicker
              value={payPeriod}
              onChange={setPayPeriod}
              buttonClassName="h-9 rounded-xl text-xs"
            />
          </div>
          <Button variant="outline" size="sm" onClick={loadPayroll} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button
            size="sm"
            onClick={openBulkPay}
            disabled={runningBulk || eligibleEmployees.length === 0}
            className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Send className="w-3.5 h-3.5" />
            {selectedIds.length > 0 ? `Pay Selected (${bulkTargets.length})` : `Run Bulk Payroll (${eligibleEmployees.length})`}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Estimated Monthly Liability</span>
          <p className="text-2xl font-black mt-1">{formatBDT(data?.totalMonthlyLiability || 0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Disbursed for {payPeriod}</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatBDT(data?.totalPaidThisPeriod || 0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Unpaid Employees</span>
          <p className="text-2xl font-black text-amber-600 mt-1">{data?.pendingEmployeesCount ?? 0}</p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "employees" | "history")}>
        <TabsList className="h-auto bg-transparent p-0 flex gap-2">
          <TabsTrigger
            value="employees"
            className="h-auto flex-none px-4 py-1.5 rounded-xl text-xs font-bold bg-card border border-border! text-muted-foreground data-active:bg-primary data-active:text-primary-foreground data-active:border-primary! dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            Employee Roster ({data?.employees.length || 0})
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="h-auto flex-none px-4 py-1.5 rounded-xl text-xs font-bold bg-card border border-border! text-muted-foreground data-active:bg-primary data-active:text-primary-foreground data-active:border-primary! dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            Payment History ({data?.history.length || 0})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "employees" ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
              <tr>
                <th className="py-3 px-4 w-8">
                  {eligibleEmployees.length > 0 && (
                    <Checkbox
                      checked={allEligibleSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all eligible unpaid staff"
                    />
                  )}
                </th>
                <th className="py-3 px-4">Employee / Dept</th>
                <th className="py-3 px-4">Base Salary</th>
                <th className="py-3 px-4">Net Payable</th>
                <th className="py-3 px-4">Bank / Payout Info</th>
                <th className="py-3 px-4">Period Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data?.employees.map((e) => {
                const isEligibleForBulk = !e.paidForPeriod && e.baseSalary > 0 && e.status !== "Suspended";
                const paidRec = e.paidForPeriod ? e.lastPaymentRecord : null;
                return (
                  <tr key={e.id} className="hover:bg-muted/30">
                    <td className="py-3.5 px-4">
                      {isEligibleForBulk && (
                        <Checkbox
                          checked={selectedIds.includes(e.id)}
                          onCheckedChange={() => toggleSelect(e.id)}
                          aria-label={`Select ${e.fullName}`}
                        />
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-foreground block">{e.fullName} ({e.staffCode})</span>
                      <span className="text-[11px] text-muted-foreground">
                        {e.departmentName} • {e.designationTitle} • {e.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {formatBDT(e.baseSalary)}
                      {paidRec && (paidRec.bonus > 0 || paidRec.deductions > 0) && (
                        <span className="block text-[10px]">
                          +{formatBDT(paidRec.bonus)} / -{formatBDT(paidRec.deductions)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-foreground">{formatBDT(e.netSalary)}</td>
                    <td className="py-3.5 px-4 text-[11px] text-muted-foreground">
                      {e.paymentMethod}
                      {e.bankName && <span className="block">{e.bankName} ({e.bankAccountNumber || "—"})</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {e.paidForPeriod ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600">
                          <CheckCircle2 className="w-3 h-3" /> Paid
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {!e.paidForPeriod && (
                        <Button size="sm" variant="outline" onClick={() => openIndividualPay(e)} className="rounded-xl text-xs">
                          Pay Salary
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
              <tr>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Base + Bonus - Ded</th>
                <th className="py-3 px-4">Net Disbursed</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Paid On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data?.history.map((h) => (
                <tr key={h.id}>
                  <td className="py-3.5 px-4 font-mono font-bold">{h.payPeriod}</td>
                  <td className="py-3.5 px-4 font-semibold">{h.staffName} ({h.staffCode})</td>
                  <td className="py-3.5 px-4 text-muted-foreground">
                    {formatBDT(h.baseSalary)} + {formatBDT(h.bonus)} - {formatBDT(h.deductions)}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-emerald-600">{formatBDT(h.netAmount)}</td>
                  <td className="py-3.5 px-4">{h.paymentMethod}</td>
                  <td className="py-3.5 px-4 text-muted-foreground">{formatBdDateTime(h.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={Boolean(payingEmp)}
        onOpenChange={(o) => {
          if (!o) {
            setPayingEmp(null);
            setPayError(null);
          }
        }}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Pay Salary: {payingEmp?.fullName} ({payPeriod})</DialogTitle></DialogHeader>
          <form onSubmit={payForm.handleSubmit(handlePayIndividual)} className="space-y-3 text-xs pt-2">
            <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Base Salary:</span>
                <strong className="text-foreground">{formatBDT(payingEmp?.baseSalary || 0)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Net Payable:</span>
                <strong className={previewNetPayable > 0 ? "text-emerald-600" : "text-destructive"}>
                  {formatBDT(previewNetPayable)}
                </strong>
              </div>
              {payingEmp?.bankName && (
                <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                  Account: {payingEmp.bankName} — {payingEmp.bankAccountNumber || "—"}
                </p>
              )}
            </div>
            {payError && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{payError}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Bonus (Optional)</label>
                <Input type="number" min={0} step="0.01" placeholder="0" {...payForm.register("bonus")} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Deductions (Optional)</label>
                <Input type="number" min={0} step="0.01" placeholder="0" {...payForm.register("deductions")} />
              </div>
            </div>
            <Controller
              control={payForm.control}
              name="paymentMethod"
              render={({ field }) => (
                <AppSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  options={PAYROLL_METHOD_OPTIONS}
                  className="h-9 rounded-md px-3 text-xs"
                />
              )}
            />
            <Input
              placeholder="Payroll notes / transaction ref..."
              {...payForm.register("notes")}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPayingEmp(null);
                  setPayError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={payForm.formState.isSubmitting || previewNetPayable <= 0}>
                {payForm.formState.isSubmitting ? "Processing..." : "Confirm Salary Payout"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={bulkOpen}
        onOpenChange={(o) => {
          if (!o) {
            setBulkOpen(false);
            setBulkError(null);
          }
        }}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Run Bulk Payroll ({payPeriod}) — {bulkTargets.length} Employee{bulkTargets.length === 1 ? "" : "s"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={bulkForm.handleSubmit(handleBulkPayroll)} className="space-y-3 text-xs pt-2">
            <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Eligible Employees:</span>
                <strong className="text-foreground">{bulkTargets.length}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Base Salary Total:</span>
                <strong className="text-foreground">{formatBDT(bulkBaseTotal)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Disbursement:</span>
                <strong className={bulkPreviewTotal > 0 ? "text-emerald-600" : "text-destructive"}>
                  {formatBDT(bulkPreviewTotal)}
                </strong>
              </div>
            </div>
            {bulkError && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{bulkError}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Bonus / Staff (Optional)</label>
                <Input type="number" min={0} step="0.01" placeholder="0" {...bulkForm.register("bonus")} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Deductions / Staff (Optional)</label>
                <Input type="number" min={0} step="0.01" placeholder="0" {...bulkForm.register("deductions")} />
              </div>
            </div>
            <Controller
              control={bulkForm.control}
              name="paymentMethod"
              render={({ field }) => (
                <AppSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  options={BULK_METHOD_OPTIONS}
                  className="h-9 rounded-md px-3 text-xs"
                />
              )}
            />
            <Input
              placeholder="Bulk payroll notes / batch reference..."
              {...bulkForm.register("notes")}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBulkOpen(false);
                  setBulkError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={runningBulk || bulkTargets.length === 0 || bulkPreviewTotal <= 0}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {runningBulk ? "Disbursing..." : `Confirm Bulk Payout (${bulkTargets.length})`}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
