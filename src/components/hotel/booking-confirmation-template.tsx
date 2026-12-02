"use client";

import React, { forwardRef } from "react";
import { formatDisplayDate, formatBdDateTime, normalizeToBdAmPm } from "@/lib/date-utils";
import {
  DEFAULT_CONFIRMATION_PRINT_TEMPLATE,
  type ConfirmationPrintTemplateConfig,
  type HotelInfoResponse,
} from "@/lib/settings-api";

export type PrintTemplateConfig = ConfirmationPrintTemplateConfig;
export const DEFAULT_PRINT_TEMPLATE = DEFAULT_CONFIRMATION_PRINT_TEMPLATE;

export interface PrintableBookingData {
  id: string;
  confirmationNumber: string;
  roomId?: string;
  roomName: string;
  roomCategory: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestNidNumber?: string;
  guestEmail: string;
  guestPhone: string;
  arrivalTime?: string;
  total: number;
  paymentStatus: string;
  paymentMethod: string;
  status: string;
  specialRequests?: string;
  nights: number;
}

interface SheetProps {
  booking: PrintableBookingData;
  hotelInfo: HotelInfoResponse;
  template: PrintTemplateConfig;
}

function formatBDT(amount: number): string {
  const rounded = Math.round(amount || 0);
  return `৳${rounded.toLocaleString("en-BD")}`;
}

export const BookingConfirmationSheet = forwardRef<HTMLDivElement, SheetProps>(
  function BookingConfirmationSheet({ booking, hotelInfo, template }, ref) {
    const accentClasses =
      template.accentTone === "emerald"
        ? "border-emerald-700 text-emerald-800"
        : template.accentTone === "amber"
        ? "border-amber-700 text-amber-800"
        : "border-slate-900 text-slate-900";

    const accentBadge =
      template.accentTone === "emerald"
        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
        : template.accentTone === "amber"
        ? "bg-amber-50 text-amber-800 border-amber-300"
        : "bg-slate-100 text-slate-800 border-slate-300";

    const isCompact = template.layoutStyle === "compact";
    const isExecutive = template.layoutStyle === "executive";
    const logoBadgeColor =
      template.accentTone === "amber" ? "#b45309" : "#1b5e46";

    return (
      <div
        ref={ref}
        className={`bg-white text-slate-900 font-sans ${isCompact ? "p-6 text-xs" : "p-9 text-sm"}`}
      >
        {/* Header */}
        <div className={`flex justify-between items-start gap-6 border-b-2 pb-5 ${accentClasses}`}>
          <div className="flex items-start gap-3.5">
            <div
              aria-hidden="true"
              className={`flex shrink-0 items-center justify-center rounded-xl font-semibold text-white shadow-xs hotel-display ${
                isCompact ? "h-10 w-10 text-base" : "h-11 w-11 text-lg"
              }`}
              style={{
                backgroundColor: logoBadgeColor,
                color: "#ffffff",
                fontFamily: "var(--font-serif, Georgia, serif)",
                WebkitPrintColorAdjust: "exact",
                printColorAdjust: "exact",
              }}
            >
              V
            </div>

            <div>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span
                  className="text-base font-semibold tracking-tight text-slate-900 hotel-display"
                  style={{ fontFamily: "var(--font-serif, Georgia, serif)" }}
                >
                  {hotelInfo.hotelName}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  Hotels &amp; Suites
                </span>
              </div>
              <h1 className={`${isCompact ? "text-xl" : "text-2xl"} font-extrabold tracking-tight mt-1`}>
                {template.documentTitle || DEFAULT_PRINT_TEMPLATE.documentTitle}
              </h1>
              {template.headerSubnote.trim() && (
                <p className="mt-1.5 inline-block rounded border border-slate-300 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {template.headerSubnote.trim()}
                </p>
              )}
            </div>
          </div>

          <div className="text-right space-y-1">
            <span className={`inline-block rounded-full border px-3 py-0.5 text-[11px] font-bold uppercase ${accentBadge}`}>
              {booking.status}
            </span>
            <p className="font-mono text-base font-bold text-slate-900 pt-1">
              {booking.confirmationNumber}
            </p>
            <p className="text-[11px] text-slate-500">
              Printed: {formatBdDateTime(new Date().toISOString())}
            </p>
          </div>
        </div>

        {/* Optional Hotel Contact Strip */}
        {template.showHotelContact && (
          <div className="mt-4 flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-4 py-2.5 text-[11px] text-slate-600">
            <span>{hotelInfo.address}</span>
            <span>
              {hotelInfo.phone} &bull; {hotelInfo.email}
            </span>
          </div>
        )}

        {/* Executive Banner OR Clean 2-Col Info Grid */}
        <div className={`mt-6 grid grid-cols-2 gap-5 ${isExecutive ? "rounded-xl border border-slate-300 p-4 bg-slate-50/50" : ""}`}>
          <div className="space-y-1.5">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Stay Schedule
            </h2>
            <p className="font-bold text-slate-900">
              {booking.roomName} ({booking.roomCategory})
            </p>
            <p className="text-slate-700">
              Check-In: <strong>{formatDisplayDate(booking.checkIn)}</strong> (from{" "}
              {normalizeToBdAmPm(hotelInfo.checkInTime, "2:00 PM")})
            </p>
            <p className="text-slate-700">
              Check-Out: <strong>{formatDisplayDate(booking.checkOut)}</strong> (by{" "}
              {normalizeToBdAmPm(hotelInfo.checkOutTime, "12:00 PM")})
            </p>
            <p className="text-slate-600">
              Duration: {booking.nights} {booking.nights === 1 ? "Night" : "Nights"} &bull;{" "}
              {booking.guests} {booking.guests === 1 ? "Guest" : "Guests"}
            </p>
            {booking.arrivalTime && (
              <p className="text-slate-600">
                Estimated Arrival:{" "}
                <strong>{normalizeToBdAmPm(booking.arrivalTime)}</strong>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Primary Guest
            </h2>
            <p className="font-bold text-slate-900">{booking.guestName}</p>
            {template.showGuestNid && (
              <p className="text-slate-700">
                NID Number:{" "}
                <strong className="font-mono">
                  {booking.guestNidNumber?.trim() || "Provided at Check-In"}
                </strong>
              </p>
            )}
            <p className="text-slate-700">{booking.guestEmail}</p>
            <p className="text-slate-700">{booking.guestPhone}</p>
          </div>
        </div>

        {/* Special Requests */}
        {template.showSpecialRequests && booking.specialRequests?.trim() && (
          <div className="mt-5 rounded-lg border border-slate-200 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Special Requests &amp; Preferences
            </p>
            <p className="mt-1 text-slate-700">{booking.specialRequests}</p>
          </div>
        )}

        {/* Payment Breakdown */}
        {template.showPriceBreakdown && (
          <div className="mt-6 rounded-xl border border-slate-300 overflow-hidden">
            <div className="bg-slate-100 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600 flex justify-between">
              <span>Charges &amp; Settlement</span>
              <span>Currency: {hotelInfo.currency || "BDT"}</span>
            </div>
            <div className="p-4 space-y-2">
              <div className="flex justify-between text-slate-700">
                <span>
                  Accommodation ({booking.nights}{" "}
                  {booking.nights === 1 ? "Night" : "Nights"})
                </span>
                <span>{formatBDT(booking.total)}</span>
              </div>
              <div className="flex justify-between text-slate-500 text-xs">
                <span>Taxes &amp; Service Fees</span>
                <span>Included</span>
              </div>
              <div className="flex justify-between items-center border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
                <span>Total Amount</span>
                <span>{formatBDT(booking.total)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600 pt-1">
                <span>Payment Status: <strong>{booking.paymentStatus}</strong></span>
                <span>Method: <strong>{booking.paymentMethod}</strong></span>
              </div>
            </div>
          </div>
        )}

        {/* Cancellation Policy */}
        {template.showCancellationPolicy && (
          <div className="mt-5 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-slate-800 block mb-0.5">
              Cancellation &amp; Check-In Policy Summary
            </strong>
            Cancel 7+ days before check-in for a 100% refund; 3–6 days prior for a 50%
            refund; within 72 hours for 0% refund. All times follow Bangladesh Standard
            Time (BST, AM/PM).
          </div>
        )}

        {/* Custom Saved Footer */}
        <div className="mt-8 border-t border-dashed border-slate-300 pt-4 text-center text-[11px] text-slate-600 space-y-1">
          <p className="font-semibold text-slate-800">
            {template.footerMessage || DEFAULT_PRINT_TEMPLATE.footerMessage}
          </p>
          <p className="text-slate-400">
            {hotelInfo.hotelName} &bull; Computer-generated reservation confirmation
          </p>
        </div>
      </div>
    );
  }
);
