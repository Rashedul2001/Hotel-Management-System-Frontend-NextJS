"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto py-1 animate-pulse">
      {/* Header + Weather Skeleton */}
      <div className="rounded-3xl border border-border/60 bg-card p-6 space-y-5">
        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-36 rounded-full" />
          </div>
          <Skeleton className="h-8 w-48 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-2">
            <Skeleton className="h-9 w-72 rounded-xl" />
            <Skeleton className="h-4 w-80 rounded-lg" />
            <Skeleton className="h-4 w-64 rounded-lg" />
          </div>
          <div className="lg:col-span-6">
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        </div>
      </div>

      {/* Slim Alert Strip */}
      <Skeleton className="h-12 w-full rounded-2xl" />

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-border/60 bg-card p-5 space-y-3"
          >
            <div className="flex justify-between items-start">
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="h-5 w-14 rounded-md" />
            </div>
            <Skeleton className="h-3 w-32 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>

      {/* Chart + Front Desk Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl border border-border/60 bg-card p-6 space-y-4">
          <Skeleton className="h-6 w-52 rounded-lg" />
          <Skeleton className="h-56 w-full rounded-2xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 rounded-3xl border border-border/60 bg-card p-6 space-y-3">
          <Skeleton className="h-6 w-44 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-xl" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      </div>

      {/* 4 Slim Department Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
