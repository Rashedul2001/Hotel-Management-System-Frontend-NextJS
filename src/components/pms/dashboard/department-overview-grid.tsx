"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Sparkles,
  Star,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";
import { formatBDT } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";
import type {
  DepartmentOverviews,
  ExecutivePulse,
} from "@/types/dashboard";

interface DepartmentOverviewGridProps {
  departments: DepartmentOverviews;
  executive?: ExecutivePulse;
}

export function DepartmentOverviewGrid({
  departments,
  executive,
}: DepartmentOverviewGridProps) {
  const { housekeeping, maintenance, roomService, inventory } = departments;
  const firstHkTask = housekeeping.activeTasks[0];
  const firstMaintIssue = maintenance.criticalAndOpenIssues[0];
  const firstCriticalStock = inventory.criticalStockItems[0];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Housekeeping */}
      <Link
        href="/pms/housekeeping"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Sparkles className="size-4" />
              </div>
              <span className="text-sm font-bold text-foreground">Housekeeping</span>
            </div>
            <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-amber-600 dark:text-amber-400">
                {housekeeping.roomsRequiringCleaning}
              </span>
              <span className="text-[10px] text-muted-foreground">Dirty</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-sky-600 dark:text-sky-400">
                {housekeeping.roomsBeingCleaned + housekeeping.roomsAwaitingInspection}
              </span>
              <span className="text-[10px] text-muted-foreground">Active</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span
                className={cn(
                  "block text-sm font-bold",
                  housekeeping.overdueTasks > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {housekeeping.overdueTasks}
              </span>
              <span className="text-[10px] text-muted-foreground">Overdue</span>
            </div>
          </div>
        </div>

        <p className="mt-3 pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground truncate">
          {firstHkTask
            ? `Next: Room ${firstHkTask.roomNumber} (${firstHkTask.priority})`
            : `${housekeeping.completedTasksToday} room(s) cleaned this period`}
        </p>
      </Link>

      {/* 2. Maintenance */}
      <Link
        href="/pms/maintenance/work-orders"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Wrench className="size-4" />
              </div>
              <span className="text-sm font-bold text-foreground">Maintenance</span>
            </div>
            <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-foreground">
                {maintenance.openMaintenanceRequests}
              </span>
              <span className="text-[10px] text-muted-foreground">Open</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-sky-600 dark:text-sky-400">
                {maintenance.inProgressWorkOrders}
              </span>
              <span className="text-[10px] text-muted-foreground">Active</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span
                className={cn(
                  "block text-sm font-bold",
                  maintenance.criticalIssues > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {maintenance.criticalIssues}
              </span>
              <span className="text-[10px] text-muted-foreground">Critical</span>
            </div>
          </div>
        </div>

        <p className="mt-3 pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground truncate">
          {firstMaintIssue
            ? `${firstMaintIssue.location}: ${firstMaintIssue.title}`
            : `${maintenance.recentlyCompleted} resolved this period`}
        </p>
      </Link>

      {/* 3. Room Service & Dining */}
      <Link
        href="/pms/room-service"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <UtensilsCrossed className="size-4" />
              </div>
              <span className="text-sm font-bold text-foreground">Room Service</span>
            </div>
            <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-amber-600 dark:text-amber-400">
                {roomService.pendingOrders}
              </span>
              <span className="text-[10px] text-muted-foreground">Pending</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-sky-600 dark:text-sky-400">
                {roomService.inProgressOrders}
              </span>
              <span className="text-[10px] text-muted-foreground">Preparing</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {roomService.totalOrdersToday}
              </span>
              <span className="text-[10px] text-muted-foreground">Period</span>
            </div>
          </div>
        </div>

        <p className="mt-3 pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground truncate">
          Period F&B Revenue:{" "}
          <strong className="text-foreground">
            {formatBDT(roomService.totalFnbRevenueToday)}
          </strong>
        </p>
      </Link>

      {/* 4. Inventory & Guest Satisfaction */}
      <Link
        href="/pms/inventory"
        className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <Boxes className="size-4" />
              </div>
              <span className="text-sm font-bold text-foreground">Inventory & Pulse</span>
            </div>
            <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span
                className={cn(
                  "block text-sm font-bold",
                  inventory.outOfStockItems > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-foreground"
                )}
              >
                {inventory.outOfStockItems}
              </span>
              <span className="text-[10px] text-muted-foreground">Out Stock</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="block text-sm font-bold text-amber-600 dark:text-amber-400">
                {inventory.lowStockItems}
              </span>
              <span className="text-[10px] text-muted-foreground">Low Stock</span>
            </div>
            <div className="rounded-xl bg-background/70 border border-border/50 py-1.5">
              <span className="inline-flex items-center justify-center gap-0.5 text-sm font-bold text-amber-500">
                <Star className="size-3 fill-amber-400 text-amber-400" />
                {executive ? executive.averageGuestRating.toFixed(1) : "—"}
              </span>
              <span className="block text-[10px] text-muted-foreground">
                {executive ? `${executive.totalReviewsCount} Rev` : "Rating"}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 pt-2.5 border-t border-border/50 text-[11px] text-muted-foreground truncate">
          {firstCriticalStock
            ? `Alert: ${firstCriticalStock.itemName} (${firstCriticalStock.currentStock} ${firstCriticalStock.unitOfMeasure})`
            : `${inventory.pendingPurchaseRequests} purchase req · ${executive?.unreadInquiriesCount ?? 0} inquiries`}
        </p>
      </Link>
    </div>
  );
}
