"use client";

import React, { forwardRef } from "react";
import type { Reservation } from "@/lib/reservations-api";
import type { HotelInfoResponse } from "@/lib/settings-api";
import { formatBDT } from "@/lib/dashboard-api";
import { normalizeToBdAmPm } from "@/lib/date-utils";
import { PrintBrandHeader } from "./brand-header";
import { TemplateSlot } from "./template-slot";

interface RegistrationFolioCardTemplateProps {
  reservation?: Reservation;
  hotelInfo?: HotelInfoResponse;
  showPlaceholders?: boolean;
}

/**
 * Printable Guest Registration & Front Desk Folio Card used inside PMS Reservation Details.
 */
export const RegistrationFolioCardTemplate = forwardRef<
  HTMLDivElement,
  RegistrationFolioCardTemplateProps
>(function RegistrationFolioCardTemplate({ reservation, hotelInfo, showPlaceholders = false }, ref) {
  return (
    <div ref={ref} className="p-8 bg-white text-slate-900 font-sans max-w-2xl mx-auto">
      <PrintBrandHeader
        hotelName={hotelInfo?.hotelName}
        subtitle="Hotels & Suites"
        contactLine={`${hotelInfo?.address ?? ""} • ${hotelInfo?.frontDeskPhone || hotelInfo?.phone || ""} • ${hotelInfo?.email ?? ""}`}
        showPlaceholders={showPlaceholders}
        className="mb-6"
        rightContent={
          <div className="text-xs">
            <p className="font-bold uppercase tracking-widest text-slate-900">
              Guest Registration &amp; Folio
            </p>
            <p className="font-mono font-bold text-sm mt-1">
              <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.confirmationNumber">
                {reservation?.confirmationNumber}
              </TemplateSlot>
            </p>
            <p className="uppercase text-[10px] font-semibold text-slate-500 mt-0.5">
              Status:{" "}
              <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.status">
                {reservation?.status}
              </TemplateSlot>
            </p>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="space-y-1">
          <p className="font-bold uppercase text-[10px] tracking-wider text-slate-500">
            Primary Guest
          </p>
          <p className="font-bold text-sm text-slate-900">
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.guestName">
              {reservation?.guestName}
            </TemplateSlot>
          </p>
          <p>
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.guestEmail">
              {reservation?.guestEmail}
            </TemplateSlot>
          </p>
          <p>
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.guestPhone">
              {reservation?.guestPhone}
            </TemplateSlot>
          </p>
          {(showPlaceholders || reservation?.guestNidNumber) && (
            <p>
              NID / Passport:{" "}
              <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.guestNidNumber">
                {reservation?.guestNidNumber}
              </TemplateSlot>
            </p>
          )}
        </div>

        <div className="space-y-1 text-right">
          <p className="font-bold uppercase text-[10px] tracking-wider text-slate-500">
            Accommodation &amp; Dates
          </p>
          <p className="font-bold text-slate-900">
            {showPlaceholders ? (
              <>
                Room #<TemplateSlot showPlaceholder token="reservation.roomNumber" /> (
                <TemplateSlot showPlaceholder token="reservation.roomCategory" />)
              </>
            ) : reservation ? (
              `${reservation.roomNumber ? `Room #${reservation.roomNumber}` : reservation.roomName} (${reservation.roomCategory})`
            ) : null}
          </p>
          <p>
            Check-In:{" "}
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.checkInDate">
              {reservation?.checkInDate}
            </TemplateSlot>{" "}
            (
            <TemplateSlot showPlaceholder={showPlaceholders} token="hotelInfo.checkInTime">
              {normalizeToBdAmPm(hotelInfo?.checkInTime, "2:00 PM")}
            </TemplateSlot>
            )
          </p>
          <p>
            Check-Out:{" "}
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.checkOutDate">
              {reservation?.checkOutDate}
            </TemplateSlot>{" "}
            (
            <TemplateSlot showPlaceholder={showPlaceholders} token="hotelInfo.checkOutTime">
              {normalizeToBdAmPm(hotelInfo?.checkOutTime, "12:00 PM")}
            </TemplateSlot>
            )
          </p>
          <p>
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.nights">
              {reservation?.nights} night(s)
            </TemplateSlot>{" "}
            &bull;{" "}
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.guestsCount">
              {reservation?.guestsCount} guest(s)
            </TemplateSlot>
            {(showPlaceholders || reservation?.arrivalTime) && (
              <>
                {" • ETA "}
                <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.arrivalTime">
                  {reservation?.arrivalTime
                    ? normalizeToBdAmPm(reservation.arrivalTime, reservation.arrivalTime)
                    : ""}
                </TemplateSlot>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 overflow-hidden mb-6 text-xs">
        <div className="bg-slate-100 px-4 py-2 font-bold uppercase tracking-wider text-[10px] text-slate-600">
          Billing Summary
        </div>
        <div className="p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-600">Total Reservation Value</span>
            <span className="font-bold text-slate-900">
              <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.totalPrice" prefix="৳">
                {formatBDT(reservation?.totalPrice ?? 0)}
              </TemplateSlot>
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">
              Payment Status (
              <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.paymentMethod">
                {reservation?.paymentMethod || "Front Desk"}
              </TemplateSlot>
              )
            </span>
            <span className="font-semibold text-slate-800">
              <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.paymentStatus">
                {reservation?.paymentStatus || "Pending"}
              </TemplateSlot>
            </span>
          </div>
          {(showPlaceholders || typeof reservation?.amountPaid === "number") && (
            <div className="flex justify-between">
              <span className="text-slate-600">Amount Paid</span>
              <span className="font-semibold text-emerald-700">
                <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.amountPaid" prefix="৳">
                  {formatBDT(reservation?.amountPaid ?? 0)}
                </TemplateSlot>
              </span>
            </div>
          )}
          {(showPlaceholders || typeof reservation?.balanceDue === "number") && (
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold">
              <span>Balance Due</span>
              <span>
                <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.balanceDue" prefix="৳">
                  {formatBDT(reservation?.balanceDue ?? 0)}
                </TemplateSlot>
              </span>
            </div>
          )}
        </div>
      </div>

      {(showPlaceholders || reservation?.specialRequests) && (
        <div className="mb-6 rounded-xl border border-slate-200 p-3.5 text-xs">
          <p className="font-bold uppercase text-[10px] text-slate-500 mb-1">
            Special Requests &amp; Notes
          </p>
          <p className="text-slate-700">
            <TemplateSlot showPlaceholder={showPlaceholders} token="reservation.specialRequests">
              {reservation?.specialRequests}
            </TemplateSlot>
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-10 pt-8 mt-8 border-t border-slate-200 text-xs text-slate-600">
        <div>
          <div className="border-b border-slate-400 h-8" />
          <p className="mt-1.5 font-semibold">Guest Signature &amp; Date</p>
        </div>
        <div>
          <div className="border-b border-slate-400 h-8" />
          <p className="mt-1.5 font-semibold">
            Front Desk Officer (
            <TemplateSlot showPlaceholder={showPlaceholders} token="hotelInfo.hotelName">
              {hotelInfo?.hotelName}
            </TemplateSlot>
            )
          </p>
        </div>
      </div>
    </div>
  );
});
