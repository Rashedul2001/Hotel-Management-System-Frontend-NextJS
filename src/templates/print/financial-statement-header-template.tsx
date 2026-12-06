"use client";

import type { HotelInfoResponse } from "@/lib/settings-api";
import { PrintBrandHeader } from "./brand-header";
import { TemplateSlot } from "./template-slot";

interface FinancialStatementHeaderTemplateProps {
  hotelInfo?: HotelInfoResponse;
  subtitle: string;
  statementLabel: string;
  printedDate?: string;
  showPlaceholders?: boolean;
}

/**
 * Print-only letterhead banner shared by PMS Operational Reports and Revenue Statements.
 * In `showPlaceholders` mode (See Templates page), also renders a wireframe statement preview.
 */
export function FinancialStatementHeaderTemplate({
  hotelInfo,
  subtitle,
  statementLabel,
  printedDate,
  showPlaceholders = false,
}: FinancialStatementHeaderTemplateProps) {
  return (
    <div
      className={
        showPlaceholders
          ? "rounded-xl bg-white p-8 text-slate-900 max-w-2xl mx-auto font-sans"
          : "hidden print:block rounded-xl bg-white p-4 text-slate-900"
      }
    >
      <PrintBrandHeader
        hotelName={hotelInfo?.hotelName}
        subtitle={showPlaceholders ? "Hotels & Suites · {{statementCategory}}" : subtitle}
        contactLine={`${hotelInfo?.address ?? ""} • ${hotelInfo?.phone ?? ""} • ${hotelInfo?.email ?? ""}`}
        showPlaceholders={showPlaceholders}
        rightContent={
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <TemplateSlot showPlaceholder={showPlaceholders} token="statementLabel">
                {statementLabel}
              </TemplateSlot>
            </p>
            <p className="text-xs font-semibold text-slate-700 mt-0.5">
              {showPlaceholders ? (
                <>
                  Printed <TemplateSlot showPlaceholder token="printedDate" />
                </>
              ) : printedDate ? (
                `Printed ${printedDate}`
              ) : (
                "Official Statement"
              )}
            </p>
          </div>
        }
      />

      {showPlaceholders && (
        <div className="mt-6 space-y-5 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <p className="text-sm font-bold text-slate-900">
                Financial Performance (<TemplateSlot showPlaceholder token="dateRange.from" /> to{" "}
                <TemplateSlot showPlaceholder token="dateRange.to" />)
              </p>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Total Realized Revenue</span>
                <TemplateSlot showPlaceholder token="kpis.totalRevenue" prefix="৳" />
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Total Operating Expenses</span>
                <TemplateSlot showPlaceholder token="kpis.totalExpenses" prefix="৳" />
              </div>
              <div className="flex justify-between py-1 font-bold">
                <span>Net Profit</span>
                <TemplateSlot showPlaceholder token="kpis.netProfit" prefix="৳" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <p className="text-sm font-bold text-slate-900">Department Operations Snapshot</p>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Reservations Created</span>
                <TemplateSlot showPlaceholder token="ops.reservations.total" />
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Housekeeping Clean / Total</span>
                <span>
                  <TemplateSlot showPlaceholder token="ops.housekeeping.clean" /> /{" "}
                  <TemplateSlot showPlaceholder token="ops.housekeeping.total" />
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>ADR / RevPAR</span>
                <span>
                  <TemplateSlot showPlaceholder token="kpis.adr" prefix="৳" /> /{" "}
                  <TemplateSlot showPlaceholder token="kpis.revPar" prefix="৳" />
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-slate-500">
            Monthly &amp; Departmental Ledger Charts + Audit Tables (rendered dynamically from{" "}
            <TemplateSlot showPlaceholder token="reportRows" />)
          </div>
        </div>
      )}
    </div>
  );
}
