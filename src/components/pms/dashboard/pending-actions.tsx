"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PendingActionAlert } from "@/types/dashboard";

interface PendingActionsProps {
  actions: PendingActionAlert[];
}

const SEVERITY_PILL: Record<
  string,
  {
    wrapper: string;
    icon: React.ElementType;
    iconColor: string;
    countBg: string;
  }
> = {
  destructive: {
    wrapper:
      "border-rose-500/30 bg-rose-500/8 hover:bg-rose-500/15 text-foreground",
    icon: AlertCircle,
    iconColor: "text-rose-600 dark:text-rose-400",
    countBg: "bg-rose-500 text-white",
  },
  warning: {
    wrapper:
      "border-amber-500/30 bg-amber-500/8 hover:bg-amber-500/15 text-foreground",
    icon: AlertTriangle,
    iconColor: "text-amber-600 dark:text-amber-400",
    countBg: "bg-amber-500 text-white",
  },
  info: {
    wrapper:
      "border-sky-500/30 bg-sky-500/8 hover:bg-sky-500/15 text-foreground",
    icon: Info,
    iconColor: "text-sky-600 dark:text-sky-400",
    countBg: "bg-sky-500 text-white",
  },
  success: {
    wrapper:
      "border-emerald-500/30 bg-emerald-500/8 hover:bg-emerald-500/15 text-foreground",
    icon: CheckCircle2,
    iconColor: "text-emerald-600 dark:text-emerald-400",
    countBg: "bg-emerald-500 text-white",
  },
};

export function PendingActions({ actions }: PendingActionsProps) {
  if (actions.length === 0) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>All operational queues, approvals, and system monitors are clear.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 px-4 py-3 shadow-xs">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center justify-center rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            {actions.length}
          </span>
          <span className="text-xs font-semibold text-foreground">
            Attention Required
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {actions.map((action) => {
            const style = SEVERITY_PILL[action.severity] || SEVERITY_PILL.warning;
            const Icon = style.icon;

            return (
              <Link
                key={action.id}
                href={action.actionHref}
                title={action.description}
                className={cn(
                  "group inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                  style.wrapper
                )}
              >
                <Icon className={cn("size-3.5 shrink-0", style.iconColor)} />
                <span className="font-semibold">{action.title}</span>
                <span
                  className={cn(
                    "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                    style.countBg
                  )}
                >
                  {action.count}
                </span>
                <ChevronRight className="size-3 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
