"use client";

import * as React from "react";
import { parseTimeParts, formatTimeParts } from "@/lib/date-utils";
import { cn } from "@/lib/utils";

interface BdTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  selectClassName?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES_60 = Array.from({ length: 60 }, (_, idx) =>
  String(idx).padStart(2, "0")
);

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
    "h-10 rounded-xl border border-input bg-background px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50",
    selectClassName
  );

  return (
    <div
      className={cn("flex items-center gap-1.5", className)}
      role="group"
      aria-label={ariaLabel}
    >
      <select
        aria-label="Hour"
        disabled={disabled}
        value={parts.hour12}
        onChange={(e) =>
          onChange(
            formatTimeParts(Number(e.target.value), parts.minute, parts.period)
          )
        }
        className={baseSelect}
      >
        {HOURS_12.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>

      <span className="text-xs font-bold text-muted-foreground">:</span>

      <select
        aria-label="Minute"
        disabled={disabled}
        value={parts.minute}
        onChange={(e) =>
          onChange(formatTimeParts(parts.hour12, e.target.value, parts.period))
        }
        className={baseSelect}
      >
        {MINUTES_60.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>

      <select
        aria-label="AM or PM"
        disabled={disabled}
        value={parts.period}
        onChange={(e) =>
          onChange(
            formatTimeParts(
              parts.hour12,
              parts.minute,
              e.target.value === "AM" ? "AM" : "PM"
            )
          )
        }
        className={baseSelect}
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
}
