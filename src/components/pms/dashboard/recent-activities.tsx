"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  Shield,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RecentActivityItem } from "@/types/dashboard";

interface RecentActivitiesProps {
  activities: RecentActivityItem[];
}

const TYPE_ICONS: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  reservation: {
    icon: BookmarkCheck,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-500/10",
  },
  checkin: {
    icon: CheckCircle2,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  checkout: {
    icon: Clock,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
  },
  payment: {
    icon: CreditCard,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  room_status: {
    icon: Layers,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-500/10",
  },
  housekeeping: {
    icon: Sparkles,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
  },
  maintenance: {
    icon: Wrench,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-500/10",
  },
  order: {
    icon: UtensilsCrossed,
    color: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-500/10",
  },
  security: {
    icon: Shield,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-500/10",
  },
};

export function RecentActivities({ activities }: RecentActivitiesProps) {
  const [filterType, setFilterType] = useState<string>("all");

  const filtered =
    filterType === "all"
      ? activities
      : filterType === "ops"
      ? activities.filter((a) =>
          ["housekeeping", "maintenance", "room_status", "order"].includes(a.type)
        )
      : activities.filter((a) => a.type === filterType);

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 md:p-6 shadow-xs flex flex-col justify-between space-y-4 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Activity className="size-4" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-foreground">
                Live Operations Audit Feed
              </h3>
              <p className="text-xs text-muted-foreground">
                Latest front desk, payment, room, and security actions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 text-[11px]">
            {[
              { key: "all", label: "All" },
              { key: "checkin", label: "Desk" },
              { key: "payment", label: "Pay" },
              { key: "ops", label: "Ops" },
              { key: "security", label: "Admin" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterType(tab.key)}
                className={cn(
                  "rounded-lg px-2 py-1 font-medium transition-colors",
                  filterType === tab.key
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Feed Items (max 6 rows) */}
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
              No recent activity matching this filter.
            </div>
          ) : (
            filtered.slice(0, 6).map((item) => {
              const cfg = TYPE_ICONS[item.type] || TYPE_ICONS.reservation;
              const Icon = cfg.icon;

              return (
                <Link
                  key={item.id}
                  href={item.navigationHref || "/pms/audit-logs"}
                  className="group flex items-start justify-between gap-3 rounded-2xl border border-border/50 bg-background/50 p-3 text-xs transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg",
                        cfg.bg,
                        cfg.color
                      )}
                    >
                      <Icon className="size-3.5" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="block text-[10px] font-semibold text-foreground">
                      {item.timeAgo}
                    </span>
                    <span className="block text-[10px] text-muted-foreground truncate max-w-[96px]">
                      {item.staffOrGuestName}
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-border/50">
        <Link
          href="/pms/audit-logs"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent/60 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
        >
          <span>View Complete Audit Log</span>
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}
