"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TemplateSlot } from "./template-slot";

export interface PrintBrandHeaderProps {
  hotelName?: string | null;
  subtitle?: string | null;
  contactLine?: string | null;
  rightContent?: ReactNode;
  accentColor?: string;
  compact?: boolean;
  className?: string;
  showPlaceholders?: boolean;
}

/**
 * Shared brand letterhead matching the public Navbar "V" logo lockup.
 * Used across all printed confirmations, folios, receipts, registration cards, and statements.
 */
export function PrintBrandHeader({
  hotelName,
  subtitle = "Hotels & Suites",
  contactLine,
  rightContent,
  accentColor = "#1b5e46",
  compact = false,
  className,
  showPlaceholders = false,
}: PrintBrandHeaderProps) {
  const displayName = hotelName?.trim() || "Hotel Velora";

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl font-semibold text-white shadow-xs hotel-display",
            compact ? "h-9 w-9 text-base" : "h-11 w-11 text-lg"
          )}
          style={{
            backgroundColor: accentColor,
            color: "#ffffff",
            fontFamily: "var(--font-serif, Georgia, serif)",
            WebkitPrintColorAdjust: "exact",
            printColorAdjust: "exact",
          }}
        >
          V
        </div>

        <div className="min-w-0">
          <div className="flex flex-col leading-none">
            <span
              className={cn(
                "font-semibold tracking-tight text-slate-900 hotel-display",
                compact ? "text-xl" : "text-2xl"
              )}
              style={{ fontFamily: "var(--font-serif, Georgia, serif)" }}
            >
              <TemplateSlot showPlaceholder={showPlaceholders} token="hotelInfo.hotelName">
                {displayName}
              </TemplateSlot>
            </span>
            {(subtitle || showPlaceholders) && (
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.26em] text-slate-500">
                {subtitle}
              </span>
            )}
          </div>

          {(contactLine || showPlaceholders) && (
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              {showPlaceholders ? (
                <>
                  <TemplateSlot showPlaceholder token="hotelInfo.address" />
                  {" • "}
                  <TemplateSlot showPlaceholder token="hotelInfo.phone" />
                  {" • "}
                  <TemplateSlot showPlaceholder token="hotelInfo.email" />
                </>
              ) : (
                contactLine
              )}
            </p>
          )}
        </div>
      </div>

      {rightContent ? <div className="shrink-0 text-right">{rightContent}</div> : null}
    </div>
  );
}
