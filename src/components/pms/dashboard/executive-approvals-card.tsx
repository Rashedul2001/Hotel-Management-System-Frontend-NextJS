"use client";

import React from "react";
import Link from "next/link";
import {
  BadgePercent,
  ClipboardCheck,
  ExternalLink,
  MailQuestion,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { formatBDT } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";
import type { ExecutivePulse } from "@/types/dashboard";

interface ExecutiveApprovalsCardProps {
  executive?: ExecutivePulse;
}

export function ExecutiveApprovalsCard({ executive }: ExecutiveApprovalsCardProps) {
  if (!executive) return null;

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 md:p-6 shadow-xs flex flex-col justify-between space-y-4 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ClipboardCheck className="size-4" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-foreground">
                Approvals, Staff & Guest Pulse
              </h3>
              <p className="text-xs text-muted-foreground">
                Executive decisions, workforce status, and guest communication
              </p>
            </div>
          </div>
        </div>

        {/* 4 Summary Tiles */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/pms/finance/fund-requests"
            className="rounded-2xl border border-border/60 bg-background/60 p-3 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Fund Requests</span>
              <Wallet className="size-3.5 text-amber-500" />
            </div>
            <p className="mt-1 text-lg font-bold text-foreground">
              {executive.pendingFundRequestsCount} Pending
            </p>
            <p className="text-[11px] text-muted-foreground">
              Total: {formatBDT(executive.pendingFundRequestsAmount)}
            </p>
          </Link>

          <Link
            href="/pms/staff"
            className="rounded-2xl border border-border/60 bg-background/60 p-3 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Workforce & Payroll</span>
              <Users className="size-3.5 text-sky-500" />
            </div>
            <p className="mt-1 text-lg font-bold text-foreground">
              {executive.activeStaffCount} / {executive.totalStaffCount} Active
            </p>
            <p className="text-[11px] text-muted-foreground">
              {executive.unpaidPayrollCountThisMonth} unpaid payroll · {executive.onLeaveStaffCount} on leave
            </p>
          </Link>

          <Link
            href="/pms/contact-messages"
            className="rounded-2xl border border-border/60 bg-background/60 p-3 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Guest Inquiries</span>
              <MailQuestion className="size-3.5 text-indigo-500" />
            </div>
            <p
              className={cn(
                "mt-1 text-lg font-bold",
                executive.unreadInquiriesCount > 0
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-foreground"
              )}
            >
              {executive.unreadInquiriesCount} Unread
            </p>
            <p className="text-[11px] text-muted-foreground">
              {executive.totalInquiriesInPeriod} received this period
            </p>
          </Link>

          <Link
            href="/pms/guests/feedback"
            className="rounded-2xl border border-border/60 bg-background/60 p-3 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Reviews & Offers</span>
              <Star className="size-3.5 text-amber-400 fill-amber-400" />
            </div>
            <p className="mt-1 text-lg font-bold text-foreground">
              ★ {executive.averageGuestRating.toFixed(1)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({executive.totalReviewsCount})
              </span>
            </p>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
              <BadgePercent className="size-3 text-emerald-500" />
              {executive.activeOffersCount} active offers · {executive.recentLowRatingCount} low (30d)
            </p>
          </Link>
        </div>

        {/* Pending Fund Request Items (if any) */}
        {executive.recentPendingFundRequests.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Awaiting Fund Approval</span>
              <Link
                href="/pms/finance/fund-requests"
                className="text-primary hover:underline normal-case font-semibold"
              >
                Review All
              </Link>
            </div>
            {executive.recentPendingFundRequests.slice(0, 3).map((req) => (
              <Link
                key={req.id}
                href="/pms/finance/fund-requests"
                className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/40 px-3 py-2 text-xs hover:bg-muted/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{req.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {req.departmentName} · {req.requestCode}
                  </p>
                </div>
                <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">
                  {formatBDT(req.amount)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-border/50 flex flex-wrap gap-2">
        <Link
          href="/pms/finance/payroll"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent/60 px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
        >
          Staff Payroll
          <ExternalLink className="size-3 text-muted-foreground" />
        </Link>
        <Link
          href="/pms/offers"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent/60 px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
        >
          Offers & Promos
          <ExternalLink className="size-3 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}
