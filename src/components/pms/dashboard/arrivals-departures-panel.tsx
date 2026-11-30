"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
} from "lucide-react";
import { formatBDT } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  ArrivalItem,
  DepartureItem,
  UpcomingReservation,
} from "@/types/dashboard";

interface ArrivalsDeparturesPanelProps {
  arrivals: ArrivalItem[];
  departures: DepartureItem[];
  upcoming?: UpcomingReservation[];
  dateFilter?: "today" | "week" | "month";
}

export function ArrivalsDeparturesPanel({
  arrivals,
  departures,
  upcoming = [],
  dateFilter = "today",
}: ArrivalsDeparturesPanelProps) {
  const [activeTab, setActiveTab] = useState<"arrivals" | "departures" | "upcoming">("arrivals");

  const periodLabel =
    dateFilter === "week"
      ? "this week"
      : dateFilter === "month"
      ? "this month"
      : "today";

  const footerHref =
    activeTab === "arrivals"
      ? "/pms/front-desk/arrivals"
      : activeTab === "departures"
      ? "/pms/front-desk/departures"
      : "/pms/reservations";

  const footerLabel =
    activeTab === "arrivals"
      ? "Open Full Arrivals Queue"
      : activeTab === "departures"
      ? "Open Full Departures Queue"
      : "Manage All Reservations";

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 md:p-6 shadow-xs flex flex-col justify-between space-y-4 h-full">
      {/* Header & Tabs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Calendar className="size-4" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-foreground">
                Front Desk & Pipeline
              </h3>
              <p className="text-xs text-muted-foreground">
                {activeTab === "upcoming"
                  ? "Next confirmed future bookings"
                  : `Check-in / check-out queue for ${periodLabel}`}
              </p>
            </div>
          </div>
        </div>

        {/* 3-way segmented tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            setActiveTab(v as "arrivals" | "departures" | "upcoming")
          }
        >
          <TabsList className="grid h-auto w-full grid-cols-3 rounded-xl border border-border/70 bg-background/80 p-1">
            <TabsTrigger
              value="arrivals"
              className="h-auto flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
            >
              <LogIn className="size-3.5" />
              <span>In ({arrivals.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="departures"
              className="h-auto flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
            >
              <LogOut className="size-3.5" />
              <span>Out ({departures.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="upcoming"
              className="h-auto flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs"
            >
              <BookmarkCheck className="size-3.5" />
              <span>Next ({upcoming.length})</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Compact List Body (max 5 rows for zero bloat) */}
      <div className="flex-1 space-y-2">
        {activeTab === "arrivals" && (
          <>
            {arrivals.length === 0 ? (
              <EmptyQueue message={`No arrivals scheduled for ${periodLabel}.`} />
            ) : (
              arrivals.slice(0, 5).map((item) => {
                const checkedIn = item.checkInStatus === "CheckedIn";
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-background/50 p-3 text-xs hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground truncate">
                          {item.guestName}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {item.reservationNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {item.assignedRoomNumber ? `Room ${item.assignedRoomNumber}` : "Unassigned"} · {item.roomCategory} · {item.checkInDate}
                      </p>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          checkedIn
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {checkedIn ? (
                          <CheckCircle2 className="size-2.5" />
                        ) : (
                          <Clock className="size-2.5" />
                        )}
                        {checkedIn ? "Checked In" : "Pending"}
                      </span>
                      <div className="text-[11px] font-semibold text-foreground">
                        {formatBDT(item.totalPrice)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {activeTab === "departures" && (
          <>
            {departures.length === 0 ? (
              <EmptyQueue message={`No departures scheduled for ${periodLabel}.`} />
            ) : (
              departures.slice(0, 5).map((item) => {
                const completed = item.checkOutStatus === "Completed";
                const hasBalance = item.outstandingBalance > 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-background/50 p-3 text-xs hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground truncate">
                          {item.guestName}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {item.reservationNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {item.assignedRoomNumber ? `Room ${item.assignedRoomNumber}` : "No Room"} · Out {item.checkOutDate} ·{" "}
                        <span className={hasBalance ? "text-amber-600 font-semibold" : "text-emerald-600"}>
                          {hasBalance ? `Due ${formatBDT(item.outstandingBalance)}` : "Settled"}
                        </span>
                      </p>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          completed
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
                        )}
                      >
                        {completed ? "Checked Out" : "Pending Out"}
                      </span>
                      <div className="text-[11px] font-semibold text-foreground">
                        {formatBDT(item.totalPrice)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {activeTab === "upcoming" && (
          <>
            {upcoming.length === 0 ? (
              <EmptyQueue message="No upcoming reservations in pipeline." />
            ) : (
              upcoming.slice(0, 5).map((res) => (
                <div
                  key={res.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-background/50 p-3 text-xs hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground truncate">
                        {res.guestName}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {res.reservationReference}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {res.assignedRoomNumber ? `Room ${res.assignedRoomNumber}` : res.roomCategory} · {res.arrivalDate} ({res.nights}n)
                    </p>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        res.status === "Confirmed"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      )}
                    >
                      {res.status}
                    </span>
                    <div className="text-[11px] font-semibold text-foreground">
                      {formatBDT(res.totalPrice)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>

      {/* Footer link */}
      <div className="pt-2 border-t border-border/50">
        <Link
          href={footerHref}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent/60 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
        >
          <span>{footerLabel}</span>
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}

function EmptyQueue({ message }: { message: string }) {
  return (
    <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
      {message}
    </div>
  );
}
