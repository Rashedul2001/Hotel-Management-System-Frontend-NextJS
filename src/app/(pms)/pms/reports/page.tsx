"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";
import { PrintBrandHeader } from "@/components/shared/print-brand-header";
import { Download, FileSpreadsheet, Printer, RefreshCw } from "lucide-react";
import {
  downloadCsv,
  getOperationsReport,
  getRevenueReport,
  type OperationsReportDto,
  type RevenueReportDto,
} from "@/lib/reports-api";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { IsoDatePicker } from "@/components/ui/date-picker";

function getInitialDateRange() {
  const now = new Date();
  const fromDate = new Date(now.getTime() - 29 * 86400000);
  return {
    from: fromDate.toISOString().split("T")[0],
    to: now.toISOString().split("T")[0],
  };
}

export default function OperationsFinancialReportsPage() {
  const [from, setFrom] = useState(() => getInitialDateRange().from);
  const [to, setTo] = useState(() => getInitialDateRange().to);
  const [ops, setOps] = useState<OperationsReportDto | null>(null);
  const [rev, setRev] = useState<RevenueReportDto | null>(null);
  const [loading, setLoading] = useState(true);

  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [printedDate, setPrintedDate] = useState("");
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getHotelInfo()
      .then((info) => setHotelInfo(info))
      .catch(() => {})
      .finally(() => setPrintedDate(new Date().toLocaleDateString()));
  }, []);
  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `Velora-Executive-Report-${from}-to-${to}`,
  });

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      const [o, r] = await Promise.all([getOperationsReport(from, to), getRevenueReport(from, to)]);
      setOps(o);
      setRev(r);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExportCsv = () => {
    if (!ops || !rev) return;
    downloadCsv(
      `velora-operations-report-${from}-to-${to}.csv`,
      ["Section", "Metric", "Value"],
      [
        ["Revenue", "Total Revenue (BDT)", rev.kpis.totalRevenue],
        ["Revenue", "Total Expenses (BDT)", rev.kpis.totalExpenses],
        ["Revenue", "Net Profit (BDT)", rev.kpis.netProfit],
        ["Revenue", "Occupancy (%)", rev.kpis.occupancyRate],
        ["Reservations", "Total Created", ops.reservations.total],
        ["Housekeeping", "Total Tasks", ops.housekeeping.total],
        ["Housekeeping", "Clean Completed", ops.housekeeping.clean],
        ["Maintenance", "Work Orders Total", ops.maintenance.total],
        ["Maintenance", "Resolved", ops.maintenance.resolved],
        ["Inventory", "Total Valuation (BDT)", ops.inventory.totalValue],
        ["Inventory", "Low Stock Items", ops.inventory.lowStock],
        ["Finance", "Fund Requests Disbursed (BDT)", ops.finance.fundRequestsDisbursed],
        ["Finance", "Payroll Disbursed (BDT)", ops.finance.payrollDisbursed],
      ]
    );
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <FileSpreadsheet className="h-4 w-4" /> Executive Statements &amp; Exports
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Operations &amp; Financial Reports
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Consolidated executive summary across Revenue, Reservations, Housekeeping, Maintenance, Inventory, and Payroll.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <IsoDatePicker
            value={from}
            onChange={(val) => val && setFrom(val)}
            buttonClassName="w-36 h-9 rounded-xl text-xs bg-background"
          />
          <IsoDatePicker
            value={to}
            onChange={(val) => val && setTo(val)}
            buttonClassName="w-36 h-9 rounded-xl text-xs bg-background"
          />
          <Button variant="outline" size="sm" onClick={loadReports} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv} className="rounded-xl gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => handlePrint()} className="rounded-xl gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Print Report
          </Button>
        </div>
      </div>

      <div ref={reportRef} className="space-y-6">
        <div className="hidden print:block rounded-xl bg-white p-4 text-slate-900">
          <PrintBrandHeader
            hotelName={hotelInfo.hotelName}
            subtitle="Hotels & Suites · Operational Analytics"
            contactLine={`${hotelInfo.address} • ${hotelInfo.phone} • ${hotelInfo.email}`}
            rightContent={
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Executive Report
                </p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">
                  {printedDate ? `Printed ${printedDate}` : "Official Statement"}
                </p>
              </div>
            }
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-foreground">Financial Performance ({from} to {to})</h3>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Total Realized Revenue</span><strong className="text-emerald-600">{formatBDT(rev?.kpis.totalRevenue || 0)}</strong></div>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Total Operating Expenses</span><strong className="text-rose-600">{formatBDT(rev?.kpis.totalExpenses || 0)}</strong></div>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Fund Requests Disbursed</span><strong>{formatBDT(ops?.finance.fundRequestsDisbursed || 0)}</strong></div>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Payroll Disbursed ({ops?.finance.payrollCount || 0} payouts)</span><strong>{formatBDT(ops?.finance.payrollDisbursed || 0)}</strong></div>
            <div className="flex justify-between py-1 font-bold text-sm"><span>Net Profit</span><span>{formatBDT(rev?.kpis.netProfit || 0)}</span></div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-foreground">Department Operations Snapshot</h3>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Reservations Created</span><strong>{ops?.reservations.total ?? 0}</strong></div>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Housekeeping Clean / Total</span><strong>{ops?.housekeeping.clean ?? 0} / {ops?.housekeeping.total ?? 0}</strong></div>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Maintenance Resolved / Total</span><strong>{ops?.maintenance.resolved ?? 0} / {ops?.maintenance.total ?? 0}</strong></div>
            <div className="flex justify-between py-1 border-b border-border/50"><span>Inventory Valuation ({ops?.inventory.totalItems ?? 0} items)</span><strong>{formatBDT(ops?.inventory.totalValue || 0)}</strong></div>
            <div className="flex justify-between py-1"><span>Low Stock Items Requiring Reorder</span><strong className="text-amber-600">{ops?.inventory.lowStock ?? 0}</strong></div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-foreground">Inventory Breakdown by Department</h3>
          <table className="w-full text-left">
            <thead className="border-b border-border text-muted-foreground uppercase text-[10px]">
              <tr>
                <th className="py-2">Department</th>
                <th className="py-2 text-right">Items</th>
                <th className="py-2 text-right">Low Stock Alerts</th>
                <th className="py-2 text-right">Stock Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {ops?.inventory.byDepartment.map((d) => (
                <tr key={d.department}>
                  <td className="py-2 font-semibold">{d.department}</td>
                  <td className="py-2 text-right">{d.items}</td>
                  <td className="py-2 text-right text-amber-600 font-semibold">{d.lowStock}</td>
                  <td className="py-2 text-right font-bold">{formatBDT(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
