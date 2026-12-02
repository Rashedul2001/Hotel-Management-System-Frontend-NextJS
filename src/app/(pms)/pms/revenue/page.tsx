"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";
import { PrintBrandHeader } from "@/components/shared/print-brand-header";
import { BarChart3, Download, Printer, RefreshCw } from "lucide-react";
import { downloadCsv, getRevenueReport, type RevenueReportDto } from "@/lib/reports-api";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { IsoDatePicker } from "@/components/ui/date-picker";

function getInitialRevenueRange() {
  const now = new Date();
  const fromDate = new Date(now.getTime() - 29 * 86400000);
  return {
    from: fromDate.toISOString().split("T")[0],
    to: now.toISOString().split("T")[0],
  };
}

export default function RevenueSummaryPage() {
  const [from, setFrom] = useState(() => getInitialRevenueRange().from);
  const [to, setTo] = useState(() => getInitialRevenueRange().to);
  const [data, setData] = useState<RevenueReportDto | null>(null);
  const [loading, setLoading] = useState(true);

  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [printedDate, setPrintedDate] = useState("");
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getHotelInfo()
      .then((info) => setHotelInfo(info))
      .catch(() => {})
      .finally(() => setPrintedDate(new Date().toLocaleDateString()));
  }, []);
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Velora-Revenue-${from}-to-${to}`,
  });

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setData(await getRevenueReport(from, to));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleCsv = () => {
    if (!data) return;
    downloadCsv(
      `velora-revenue-${data.range.from}-to-${data.range.to}.csv`,
      ["Date", "Income (BDT)", "Expense (BDT)", "Net (BDT)"],
      data.dailySeries.map((d) => [d.date, d.income, d.expense, d.net])
    );
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <BarChart3 className="h-4 w-4" /> Hospitality Economics
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Revenue Summary &amp; Yields
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Analyze ADR, RevPAR, Occupancy Rate, room category yield, and daily net revenue.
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
          <Button variant="outline" size="sm" onClick={loadReport} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Apply
          </Button>
          <Button variant="outline" size="sm" onClick={handleCsv} className="rounded-xl gap-1.5">
            <Download className="w-3.5 h-3.5" /> CSV
          </Button>
          <Button size="sm" onClick={() => handlePrint()} className="rounded-xl gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Print
          </Button>
        </div>
      </div>

      <div ref={printRef} className="space-y-6">
        <div className="hidden print:block rounded-xl bg-white p-4 text-slate-900">
          <PrintBrandHeader
            hotelName={hotelInfo.hotelName}
            subtitle="Hotels & Suites · Revenue & Night Audit"
            contactLine={`${hotelInfo.address} • ${hotelInfo.phone} • ${hotelInfo.email}`}
            rightContent={
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Revenue Statement
                </p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">
                  {printedDate ? `Printed ${printedDate}` : "Official Statement"}
                </p>
              </div>
            }
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <span className="text-xs text-muted-foreground">Total Realized Revenue</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">{formatBDT(data?.kpis.totalRevenue || 0)}</p>
            <span className="text-[11px] text-muted-foreground">Room: {formatBDT(data?.kpis.roomRevenue || 0)} • Dining: {formatBDT(data?.kpis.diningRevenue || 0)}</span>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <span className="text-xs text-muted-foreground">Net Profit (After Expenses)</span>
            <p className="text-2xl font-black text-foreground mt-1">{formatBDT(data?.kpis.netProfit || 0)}</p>
            <span className="text-[11px] text-muted-foreground">Expenses: {formatBDT(data?.kpis.totalExpenses || 0)}</span>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <span className="text-xs text-muted-foreground">ADR / RevPAR</span>
            <p className="text-2xl font-black text-primary mt-1">{formatBDT(data?.kpis.adr || 0)}</p>
            <span className="text-[11px] text-muted-foreground">RevPAR: {formatBDT(data?.kpis.revPar || 0)}</span>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <span className="text-xs text-muted-foreground">Period Occupancy Rate</span>
            <p className="text-2xl font-black text-blue-600 mt-1">{data?.kpis.occupancyRate ?? 0}%</p>
            <span className="text-[11px] text-muted-foreground">
              {data?.kpis.occupiedRoomNights || 0} / {data?.kpis.availableRoomNights || 0} room-nights
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-foreground">Revenue by Room Category</h3>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground uppercase text-[10px]">
                <tr>
                  <th className="py-2">Category</th>
                  <th className="py-2 text-right">Bookings</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {data?.categoryRevenue.map((c) => (
                  <tr key={c.category}>
                    <td className="py-2.5 font-semibold">{c.category}</td>
                    <td className="py-2.5 text-right">{c.bookings}</td>
                    <td className="py-2.5 text-right font-bold text-emerald-600">{formatBDT(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-foreground">Daily Income vs Expense Series</h3>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-muted-foreground uppercase text-[10px]">
                  <tr>
                    <th className="py-2">Date</th>
                    <th className="py-2 text-right">Income</th>
                    <th className="py-2 text-right">Expense</th>
                    <th className="py-2 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {data?.dailySeries.map((d) => (
                    <tr key={d.date}>
                      <td className="py-2 font-mono">{d.date}</td>
                      <td className="py-2 text-right text-emerald-600">{formatBDT(d.income)}</td>
                      <td className="py-2 text-right text-rose-600">{formatBDT(d.expense)}</td>
                      <td className="py-2 text-right font-bold">{formatBDT(d.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
