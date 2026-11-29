import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldAlert,
  Clock,
  RotateCcw,
  UtensilsCrossed,
  CreditCard,
  Building,
  CheckCircle2,
  AlertTriangle,
  FileText,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service & Cancellation Policy | Velora Hotels & Suites",
  description:
    "Review the terms of service, cancellation policy, in-room dining billing, and guest stay rules for Velora Hotels & Suites.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="border-b border-border pb-8 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-3">
            <FileText className="size-3.5" />
            Legal & Guest Stay Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Terms of Service & Guest Policy
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Effective Date: January 1, 2026 · Last Updated: November 24, 2026
          </p>
        </div>

        {/* Highlighted Cancellation & Refund Policy Box */}
        <section
          id="cancellation"
          className="rounded-3xl border-2 border-primary/30 bg-primary/5 p-6 sm:p-8 shadow-sm relative overflow-hidden"
        >
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-primary text-primary-foreground shrink-0 shadow-md">
              <RotateCcw className="size-6" />
            </div>
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Important Policy Notice
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Official Booking Cancellation & Refund Policy
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We understand that travel plans may change. Hotel Velora enforces a transparent, automated cancellation schedule for all reservations:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-base">
                    <CheckCircle2 className="size-5 shrink-0" />
                    <span>100% Full Refund</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    If you cancel <strong>7 or more days (168+ hours)</strong> prior to your scheduled check-in date (2:00 PM local time), you are entitled to a <strong>full 100% refund</strong> of all prepaid accommodation charges.
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-base">
                    <AlertTriangle className="size-5 shrink-0" />
                    <span>50% Partial Refund</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    If you cancel <strong>between 3 and 6 days (72 to 167 hours)</strong> prior to your scheduled check-in date, <strong>50% of the total reservation cost is refunded</strong>. 50% is retained as a late room holding fee.
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-base">
                    <RotateCcw className="size-5 shrink-0" />
                    <span>No Refund (0%)</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    If you cancel <strong>less than 3 days (&lt; 72 hours)</strong> prior to check-in or afterwards, <strong>no refund is issued (0%)</strong>. 100% of the reservation is retained.
                  </p>
                </div>
              </div>

              <div className="text-xs text-muted-foreground mt-3 pt-3 border-t border-border/60">
                <p>
                  • <strong>No-Show:</strong> Guests who do not arrive on the scheduled check-in date without prior cancellation forfeit 100% of the booking amount.
                </p>
                <p className="mt-1">
                  • <strong>Processing Timeline:</strong> Approved refunds via SSLCommerz gateway (Card, bKash, Nagad, Internet Banking) are credited back to the original funding account within 5–7 business days.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Agreement to Terms */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Building className="size-5 text-primary" />
            1. Agreement to Terms & Booking Confirmation
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            By booking a room or suite, accessing our website, or using any services offered by Velora Hotels & Suites (&quot;Hotel Velora&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), you agree to comply with and be legally bound by these Terms of Service. If you do not agree to these terms, please refrain from making reservations or using hotel services.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Reservations made online are secured immediately upon successful payment authorization through our authorized gateway (SSLCommerz) or confirmation by the hotel front desk.
          </p>
        </section>

        {/* Section 2: Check-In & Check-Out */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Clock className="size-5 text-primary" />
            2. Check-In & Check-Out Regulations
          </h2>
          <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>
              • <strong>Standard Check-In Time:</strong> 2:00 PM Bangladesh Standard Time (BST). Early check-in is subject to room availability upon arrival.
            </p>
            <p>
              • <strong>Standard Check-Out Time:</strong> 12:00 PM (noon) local time. Late check-out requests must be coordinated with the Front Desk.
            </p>
            <p>
              • <strong>Guest Identification:</strong> Every adult guest must present a valid government-issued photo ID (National ID Card, Passport, or Driving License) during physical check-in.
            </p>
          </div>
        </section>

        {/* Section 3: In-Room Dining & Incidental Spendings */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <UtensilsCrossed className="size-5 text-primary" />
            3. In-Room Dining, Room Service & Folio Settlement
          </h2>
          <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>
              Hotel Velora offers luxury in-room dining and incidental hospitality services exclusively for checked-in guests. Guests may choose to:
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>
                <strong>Settle Online via SSLCommerz:</strong> Pay for food orders immediately through your guest profile or order page using Card, Mobile Financial Services (bKash/Nagad), or Net Banking.
              </li>
              <li>
                <strong>Charge to Room Folio:</strong> Add spendings to your master room stay balance to be settled upon check-out at the Front Desk.
              </li>
              <li>
                <strong>Pay at Door:</strong> Settle the charge in cash or physical POS card terminal upon delivery to your room.
              </li>
            </ul>
            <p className="mt-2 text-xs italic bg-muted/50 p-3 rounded-xl border border-border">
              All outstanding room service balances and incidental charges must be paid in full prior to departure. Unsettled amounts will be charged to the card on file or settled at the Front Desk cashier.
            </p>
          </div>
        </section>

        {/* Section 4: Payments & Security */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <CreditCard className="size-5 text-primary" />
            4. Payments & Financial Transactions
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            All online transactions on our platform are processed securely via SSLCommerz, Bangladesh&apos;s premier PCI-DSS Level 1 certified payment gateway. We never store raw debit/credit card numbers or CVV codes on our servers. All rates and fees are quoted in Bangladeshi Taka (BDT) inclusive of applicable municipal service taxes.
          </p>
        </section>

        {/* Section 5: Property Conduct & Damage */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <ShieldAlert className="size-5 text-primary" />
            5. Guest Conduct, Safety & Property Protection
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Hotel Velora is committed to maintaining a serene and safe environment for all guests. The hotel maintains a strictly non-smoking policy in all non-designated guest rooms. Guests are financially liable for any physical damage caused to hotel fixtures, smart appliances, linens, or architecture during their occupancy.
          </p>
        </section>

        {/* Section 6: Contact & Questions */}
        <section className="border-t border-border pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-foreground text-sm">Have questions regarding our terms?</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Our front office concierge is available 24/7 to assist with policy inquiries.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/contact"
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 transition"
            >
              Contact Concierge
            </Link>
            <Link
              href="/privacy"
              className="px-4 py-2 rounded-xl border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition"
            >
              Privacy Policy
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
