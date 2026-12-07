"use client";

import React, { forwardRef } from "react";
import type { FolioDetail } from "@/lib/billing-api";
import type { HotelInfoResponse } from "@/lib/settings-api";
import { formatBdDateTime } from "@/lib/date-utils";
import { PrintBrandHeader } from "./brand-header";
import { TemplateSlot } from "./template-slot";

interface GuestFolioInvoiceTemplateProps {
  detail?: FolioDetail;
  hotelInfo?: HotelInfoResponse;
  showPlaceholders?: boolean;
}

/**
 * Printable Tax Invoice & Guest Folio sheet used by PMS Billing Folios.
 * Customize invoice line-items, taxes, or signature layout directly in this template.
 */
export const GuestFolioInvoiceTemplate = forwardRef<HTMLDivElement, GuestFolioInvoiceTemplateProps>(
  function GuestFolioInvoiceTemplate({ detail, hotelInfo, showPlaceholders = false }, ref) {
    const showRefundLine = showPlaceholders || (detail?.summary.totalRefunded ?? 0) > 0;

    return (
      <div ref={ref} className="p-8 bg-white text-slate-900 font-sans max-w-2xl mx-auto">
        <PrintBrandHeader
          hotelName={hotelInfo?.hotelName}
          subtitle="Hotels & Suites"
          contactLine={`${hotelInfo?.address ?? ""} • ${hotelInfo?.email ?? ""}`}
          showPlaceholders={showPlaceholders}
          className="mb-6"
          rightContent={
            <div className="text-xs">
              <p className="font-bold uppercase tracking-widest text-sm text-slate-900">
                Tax Invoice &amp; Guest Folio
              </p>
              <p className="font-mono mt-1">
                Ref:{" "}
                <TemplateSlot showPlaceholder={showPlaceholders} token="detail.confirmationNumber">
                  {detail?.confirmationNumber}
                </TemplateSlot>
              </p>
              <p>
                Date:{" "}
                <TemplateSlot showPlaceholder={showPlaceholders} token="printedDate">
                  {showPlaceholders ? "" : formatBdDateTime(new Date(), "dd MMM yyyy")}
                </TemplateSlot>
              </p>
            </div>
          }
        />

        <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-3 rounded-lg border border-slate-200">
          <div className="space-y-1">
            <p className="font-bold uppercase text-[10px] text-slate-500">Guest Details</p>
            <p className="font-bold text-sm">
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.guestName">
                {detail?.guestName}
              </TemplateSlot>
            </p>
            <p>
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.guestEmail">
                {detail?.guestEmail}
              </TemplateSlot>
            </p>
            <p>
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.guestPhone">
                {detail?.guestPhone}
              </TemplateSlot>
            </p>
          </div>
          <div className="text-right space-y-1">
            <p className="font-bold uppercase text-[10px] text-slate-500">Stay Details</p>
            <p className="font-bold">
              Room #
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.roomNumber">
                {detail?.roomNumber}
              </TemplateSlot>{" "}
              (
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.roomCategory">
                {detail?.roomCategory}
              </TemplateSlot>
              )
            </p>
            <p>
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.checkInDate">
                {detail?.checkInDate}
              </TemplateSlot>{" "}
              to{" "}
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.checkOutDate">
                {detail?.checkOutDate}
              </TemplateSlot>{" "}
              (
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.nights">
                {detail?.nights} nights
              </TemplateSlot>
              )
            </p>
            <p>
              Status:{" "}
              <TemplateSlot showPlaceholder={showPlaceholders} token="detail.summary.paymentStatus">
                {detail?.summary.paymentStatus}
              </TemplateSlot>
            </p>
          </div>
        </div>

        <table className="w-full text-xs border-collapse mb-6">
          <thead>
            <tr className="border-b-2 border-slate-800 text-left">
              <th className="py-2">Description</th>
              <th className="py-2">Category</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {showPlaceholders ? (
              <>
                <tr className="border-b border-slate-200">
                  <td className="py-2">
                    <TemplateSlot showPlaceholder token="charges[0].description" />
                  </td>
                  <td className="py-2 text-slate-500">
                    <TemplateSlot showPlaceholder token="charges[0].category" />
                  </td>
                  <td className="py-2 text-right">
                    <TemplateSlot showPlaceholder token="charges[0].quantity" />
                  </td>
                  <td className="py-2 text-right font-semibold">
                    <TemplateSlot showPlaceholder token="charges[0].amount" prefix="৳" />
                  </td>
                </tr>
                <tr className="border-b border-slate-200">
                  <td className="py-2">
                    <TemplateSlot showPlaceholder token="charges[1].description" />
                  </td>
                  <td className="py-2 text-slate-500">
                    <TemplateSlot showPlaceholder token="charges[1].category" />
                  </td>
                  <td className="py-2 text-right">
                    <TemplateSlot showPlaceholder token="charges[1].quantity" />
                  </td>
                  <td className="py-2 text-right font-semibold">
                    <TemplateSlot showPlaceholder token="charges[1].amount" prefix="৳" />
                  </td>
                </tr>
              </>
            ) : (
              detail?.charges.map((ch) => (
                <tr key={ch.id} className="border-b border-slate-200">
                  <td className="py-2">{ch.description}</td>
                  <td className="py-2 text-slate-500">{ch.category}</td>
                  <td className="py-2 text-right">{ch.quantity}</td>
                  <td className="py-2 text-right font-semibold">৳{ch.amount.toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="ml-auto max-w-xs space-y-1.5 text-xs border-t-2 border-slate-900 pt-3">
          <div className="flex justify-between">
            <span>Total Billed Charges:</span>
            <span className="font-bold">
              <TemplateSlot showPlaceholder={showPlaceholders} token="summary.totalCharges" prefix="৳">
                ৳{(detail?.summary.totalCharges ?? 0).toLocaleString()}
              </TemplateSlot>
            </span>
          </div>
          <div className="flex justify-between">
            <span>Payments &amp; Deposits:</span>
            <span>
              <TemplateSlot showPlaceholder={showPlaceholders} token="summary.totalPaid" prefix="৳">
                ৳{(detail?.summary.totalPaid ?? 0).toLocaleString()}
              </TemplateSlot>
            </span>
          </div>
          {showRefundLine && (
            <div className="flex justify-between">
              <span>Refunds Issued:</span>
              <span>
                <TemplateSlot showPlaceholder={showPlaceholders} token="summary.totalRefunded" prefix="-৳">
                  -৳{(detail?.summary.totalRefunded ?? 0).toLocaleString()}
                </TemplateSlot>
              </span>
            </div>
          )}
          <div className="flex justify-between text-base font-black border-t border-slate-300 pt-2">
            <span>Balance Due:</span>
            <span>
              <TemplateSlot showPlaceholder={showPlaceholders} token="summary.balanceDue" prefix="৳">
                ৳{(detail?.summary.balanceDue ?? 0).toLocaleString()}
              </TemplateSlot>
            </span>
          </div>
        </div>
      </div>
    );
  }
);
