"use client";

import * as React from "react";
import { parseTimeParts, formatTimeParts } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { AppSelect } from "@/components/ui/app-select";

interface BdTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  selectClassName?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

const HOUR_OPTIONS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => ({
  value: String(h),
  label: String(h),
}));

const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, idx) => {
  const m = String(idx).padStart(2, "0");
  return { value: m, label: m };
});

const PERIOD_OPTIONS = [
  { value: "AM", label: "AM" },
  { value: "PM", label: "PM" },
];

export function BdTimePicker({
  value,
  onChange,
  className,
  selectClassName,
  disabled,
  "aria-label": ariaLabel = "Select time in AM/PM format",
}: BdTimePickerProps) {
  const parts = parseTimeParts(value || "2:00 PM");

  const baseSelect = cn(
    "h-10 w-auto min-w-[4.25rem] rounded-xl border border-input bg-background px-2.5 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50",
    selectClassName
  );

  return (
    <div
      className={cn("flex items-center gap-1.5", className)}
      role="group"
      aria-label={ariaLabel}
    >
      <AppSelect
        aria-label="Hour"
        disabled={disabled}
        value={String(parts.hour12)}
        onValueChange={(val) =>
          onChange(formatTimeParts(Number(val || 12), parts.minute, parts.period))
        }
        options={HOUR_OPTIONS}
        className={baseSelect}
      />

      <span className="text-xs font-bold text-muted-foreground">:</span>

      <AppSelect
        aria-label="Minute"
        disabled={disabled}
        value={parts.minute}
        onValueChange={(val) =>
          onChange(formatTimeParts(parts.hour12, val || "00", parts.period))
        }
        options={MINUTE_OPTIONS}
        className={baseSelect}
      />

      <AppSelect
        aria-label="AM or PM"
        disabled={disabled}
        value={parts.period}
        onValueChange={(val) =>
          onChange(
            formatTimeParts(
              parts.hour12,
              parts.minute,
              val === "AM" ? "AM" : "PM"
            )
          )
        }
        options={PERIOD_OPTIONS}
        className={cn(baseSelect, "min-w-[4.5rem]")}
      />
    </div>
  );
}
