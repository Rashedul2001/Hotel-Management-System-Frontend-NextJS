"use client";

import React, { forwardRef } from "react";
import type { CashierTransaction } from "@/lib/reservations-api";
import type { HotelInfoResponse } from "@/lib/settings-api";
import { formatBdDateTime } from "@/lib/date-utils";
import { PrintBrandHeader } from "./brand-header";
import { TemplateSlot } from "./template-slot";

interface CashierReceiptTemplateProps {
  transaction?: CashierTransaction | null;
  hotelInfo?: HotelInfoResponse;
  showPlaceholders?: boolean;
}

/**
 * Printable Official Payment / Refund Receipt used by the Front Desk Cashier Desk.
 */
export const CashierReceiptTemplate = forwardRef<HTMLDivElement, CashierReceiptTemplateProps>(
  function CashierReceiptTemplate({ transaction, hotelInfo, showPlaceholders = false }, ref) {
    return (
      <div ref={ref} className="p-8 max-w-md mx-auto bg-white text-slate-900 font-sans">
        <PrintBrandHeader
          hotelName={hotelInfo?.hotelName}
          subtitle="Hotels & Suites"
          contactLine={`${hotelInfo?.address ?? ""} • ${hotelInfo?.frontDeskPhone || hotelInfo?.phone || ""}`}
          showPlaceholders={showPlaceholders}
          compact
          className="mb-5"
          rightContent={
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Official Payment Receipt
              </p>
              <p className="font-mono text-xs font-bold text-slate-900 mt-0.5">
                #
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.transactionId">
                  {transaction?.transactionId}
                </TemplateSlot>
              </p>
            </div>
          }
        />

        {(showPlaceholders || transaction) && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Receipt / TXN ID</span>
              <span className="font-mono font-bold">
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.transactionId">
                  {transaction?.transactionId}
                </TemplateSlot>
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Booking Confirmation</span>
              <span className="font-mono font-semibold">
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.confirmationNumber">
                  {transaction?.confirmationNumber}
                </TemplateSlot>
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Guest Name</span>
              <span className="font-semibold">
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.guestName">
                  {transaction?.guestName}
                </TemplateSlot>
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Unit / Charge</span>
              <span className="font-medium">
                {showPlaceholders ? (
                  <>
                    Room #
                    <TemplateSlot showPlaceholder token="transaction.roomNumber" /> (
                    <TemplateSlot showPlaceholder token="transaction.roomCategory" />)
                  </>
                ) : transaction && transaction.roomNumber > 0 ? (
                  `Room #${transaction.roomNumber} (${transaction.roomCategory})`
                ) : (
                  transaction?.roomCategory
                )}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Payment Method</span>
              <span className="font-semibold">
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.paymentMethod">
                  {transaction?.paymentMethod}
                </TemplateSlot>
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Timestamp</span>
              <span>
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.paidAt">
                  {showPlaceholders
                    ? ""
                    : formatBdDateTime(transaction?.paidAt || new Date().toISOString())}
                </TemplateSlot>
              </span>
            </div>
            <div className="flex justify-between items-center pt-3 border-t-2 border-slate-900 text-base font-black">
              <span>TOTAL {transaction && transaction.amount < 0 ? "REFUNDED" : "PAID"}</span>
              <span>
                <TemplateSlot showPlaceholder={showPlaceholders} token="transaction.amount" prefix="৳">
                  ৳{Math.abs(transaction?.amount ?? 0).toLocaleString()}
                </TemplateSlot>
              </span>
            </div>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-dashed border-slate-300 text-center text-[11px] text-slate-500">
          <p className="font-semibold text-slate-700">
            Thank you for staying with{" "}
            <TemplateSlot showPlaceholder={showPlaceholders} token="hotelInfo.hotelName">
              {hotelInfo?.hotelName}
            </TemplateSlot>
            !
          </p>
          <p className="mt-1">Computer-generated cashier receipt. No signature required.</p>
        </div>
      </div>
    );
  }
);
