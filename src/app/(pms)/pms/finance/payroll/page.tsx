"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Banknote, CheckCircle2, RefreshCw, Send, Users } from "lucide-react";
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
import { formatBdDateTime } from "@/lib/date-utils";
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

export default function PayrollPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER]}>
      <PayrollConsole />
    </RoleGuard>
  );
}

function PayrollConsole() {
  const [payPeriod, setPayPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [data, setData] = useState<PayrollDataDto | null>(null);
  const [tab, setTab] = useState<"employees" | "history">("employees");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningBulk, setRunningBulk] = useState(false);

  const [payingEmp, setPayingEmp] = useState<PayrollEmployeeRow | null>(null);

  const payForm = useForm<PaySalaryFormValues>({
    defaultValues: {
      bonus: "0",
      deductions: "0",
      paymentMethod: "BankTransfer",
      notes: "",
    },
  });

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

  const openIndividualPay = (emp: PayrollEmployeeRow) => {
    setPayingEmp(emp);
    payForm.reset({
      bonus: String(emp.bonusAllowance || 0),
      deductions: String(emp.deductions || 0),
      paymentMethod: emp.paymentMethod || "BankTransfer",
      notes: "",
    });
  };

  const handlePayIndividual = async (values: PaySalaryFormValues) => {
    if (!payingEmp) return;
    try {
      await payIndividualSalary({
        staffMemberId: payingEmp.id,
        payPeriod,
        bonus: Number(values.bonus) || 0,
        deductions: Number(values.deductions) || 0,
        paymentMethod: values.paymentMethod,
        notes: values.notes || undefined,
      });
      toast.success(`Salary paid to ${payingEmp.fullName}!`);
      setPayingEmp(null);
      await loadPayroll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to disburse salary");
    }
  };

  const handleBulkPayroll = async () => {
    try {
      setRunningBulk(true);
      const res = await payBulkSalary({
        payPeriod,
        staffMemberIds: selectedIds.length > 0 ? selectedIds : undefined,
      });
      toast.success(res.message);
      await loadPayroll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Bulk payroll failed");
    } finally {
      setRunningBulk(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
          <Button size="sm" onClick={handleBulkPayroll} disabled={runningBulk || (data?.pendingEmployeesCount ?? 0) === 0} className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white">
            <Send className="w-3.5 h-3.5" />
            {selectedIds.length > 0 ? `Pay Selected (${selectedIds.length})` : `Run Bulk Payroll (${data?.pendingEmployeesCount ?? 0})`}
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
                <th className="py-3 px-4 w-8"></th>
                <th className="py-3 px-4">Employee / Dept</th>
                <th className="py-3 px-4">Base / Adj</th>
                <th className="py-3 px-4">Net Payable</th>
                <th className="py-3 px-4">Bank / Payout Info</th>
                <th className="py-3 px-4">Period Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data?.employees.map((e) => (
                <tr key={e.id} className="hover:bg-muted/30">
                  <td className="py-3.5 px-4">
                    {!e.paidForPeriod && e.netSalary > 0 && (
                      <Checkbox
                        checked={selectedIds.includes(e.id)}
                        onCheckedChange={() => toggleSelect(e.id)}
                        aria-label={`Select ${e.fullName}`}
                      />
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-foreground block">{e.fullName} ({e.staffCode})</span>
                    <span className="text-[11px] text-muted-foreground">{e.departmentName} • {e.designationTitle}</span>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground">
                    Base {formatBDT(e.baseSalary)}
                    {(e.bonusAllowance > 0 || e.deductions > 0) && (
                      <span className="block text-[10px]">+{formatBDT(e.bonusAllowance)} / -{formatBDT(e.deductions)}</span>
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
              ))}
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

      <Dialog open={Boolean(payingEmp)} onOpenChange={(o) => !o && setPayingEmp(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Pay Salary: {payingEmp?.fullName} ({payPeriod})</DialogTitle></DialogHeader>
          <form onSubmit={payForm.handleSubmit(handlePayIndividual)} className="space-y-3 text-xs pt-2">
            <div className="p-3 rounded-xl bg-muted/40 border border-border">
              <span className="text-muted-foreground">Base Salary:</span>{" "}
              <strong className="text-foreground">{formatBDT(payingEmp?.baseSalary || 0)}</strong>
              {payingEmp?.bankName && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Account: {payingEmp.bankName} — {payingEmp.bankAccountNumber}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Bonus</label>
                <Input type="number" {...payForm.register("bonus")} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Deductions</label>
                <Input type="number" {...payForm.register("deductions")} />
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
              <Button type="button" variant="outline" onClick={() => setPayingEmp(null)}>Cancel</Button>
              <Button type="submit" disabled={payForm.formState.isSubmitting}>Confirm Salary Payout</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
