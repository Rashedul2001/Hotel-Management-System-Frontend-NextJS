"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TemplateSlotProps {
  showPlaceholder?: boolean;
  token: string;
  prefix?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Renders live data (`children`) during normal printing, or a clear highlighted
 * placeholder token (`{{token}}`) when inspected inside the Admin See Templates view.
 */
export function TemplateSlot({
  showPlaceholder = false,
  token,
  prefix,
  children,
  className,
}: TemplateSlotProps) {
  if (!showPlaceholder) {
    return <>{children}</>;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-dashed border-emerald-600/60 bg-emerald-50 px-1.5 py-0.5 font-mono text-[0.85em] font-semibold leading-tight text-emerald-900",
        className
      )}
      style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      {prefix ?? ""}
      {`{{${token}}}`}
    </span>
  );
}
