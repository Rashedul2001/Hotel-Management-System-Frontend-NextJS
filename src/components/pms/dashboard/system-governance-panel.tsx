"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertOctagon,
  ExternalLink,
  KeyRound,
  ServerCrash,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SystemGovernance } from "@/types/dashboard";

interface SystemGovernancePanelProps {
  governance: SystemGovernance;
}

export function SystemGovernancePanel({ governance }: SystemGovernancePanelProps) {
  const hasCriticalErrors =
    governance.serverErrors24h > 0 || governance.unhandledClientErrors24h > 0;

  return (
    <section className="rounded-3xl border border-violet-500/25 bg-card p-5 md:p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
            <ShieldCheck className="size-4" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-foreground">
              SuperAdmin Platform, Security & System Watch
            </h3>
            <p className="text-xs text-muted-foreground">
              API/client error telemetry, failed logins, locked accounts, and RBAC audit stream
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/pms/users"
            className="inline-flex items-center gap-1 rounded-xl border border-border/70 bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Users & Roles
            <ExternalLink className="size-3 text-muted-foreground" />
          </Link>
          <Link
            href="/pms/audit-logs"
            className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 transition-colors"
          >
            Full Audit Console
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>

      {/* 4 Telemetry Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/pms/audit-logs"
          className="rounded-2xl border border-border/60 bg-background/60 p-3.5 hover:border-violet-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Server Logs (24h)</span>
            <ServerCrash
              className={cn(
                "size-4",
                governance.serverErrors24h > 0
                  ? "text-rose-500"
                  : "text-emerald-500"
              )}
            />
          </div>
          <p
            className={cn(
              "mt-1 text-xl font-bold",
              hasCriticalErrors
                ? "text-rose-600 dark:text-rose-400"
                : "text-foreground"
            )}
          >
            {governance.serverErrors24h} Errors
          </p>
          <p className="text-[11px] text-muted-foreground">
            {governance.serverWarnings24h} warning(s) logged in 24h
          </p>
        </Link>

        <Link
          href="/pms/audit-logs/client-errors"
          className="rounded-2xl border border-border/60 bg-background/60 p-3.5 hover:border-violet-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Client UI Errors</span>
            <AlertOctagon
              className={cn(
                "size-4",
                governance.unhandledClientErrors24h > 0
                  ? "text-amber-500"
                  : "text-emerald-500"
              )}
            />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            {governance.unhandledClientErrors24h} Unhandled
          </p>
          <p className="text-[11px] text-muted-foreground">
            {governance.totalClientErrors} total captured across frontend
          </p>
        </Link>

        <Link
          href="/pms/users"
          className="rounded-2xl border border-border/60 bg-background/60 p-3.5 hover:border-violet-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Auth & Lockouts</span>
            <ShieldAlert
              className={cn(
                "size-4",
                governance.failedLogins24h > 0 || governance.lockedOutUsersCount > 0
                  ? "text-amber-500"
                  : "text-sky-500"
              )}
            />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            {governance.failedLogins24h} Failed (24h)
          </p>
          <p className="text-[11px] text-muted-foreground">
            {governance.lockedOutUsersCount} locked account(s) currently
          </p>
        </Link>

        <Link
          href="/pms/users/roles"
          className="rounded-2xl border border-border/60 bg-background/60 p-3.5 hover:border-violet-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>RBAC & Governance</span>
            <KeyRound className="size-4 text-violet-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            {governance.privilegedUsersCount} / {governance.totalUsersCount} Users
          </p>
          <p className="text-[11px] text-muted-foreground">
            Privileged accounts · {governance.sensitiveAuditCount24h} high-risk events (24h)
          </p>
        </Link>
      </div>

      {/* High-Sensitivity Audit Stream */}
      {governance.recentSecurityEvents.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Activity className="size-3 text-violet-500" />
            <span>Recent Security, RBAC, Settings & Finance Events</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {governance.recentSecurityEvents.slice(0, 4).map((ev) => (
              <Link
                key={ev.id}
                href={ev.navigationHref || "/pms/audit-logs"}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-xs hover:bg-muted/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{ev.title}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {ev.staffOrGuestName} · {ev.description}
                  </p>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground shrink-0">
                  {ev.timeAgo}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
