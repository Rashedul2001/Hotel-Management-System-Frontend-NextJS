import React from "react";
import { Award, Crown, Sparkles } from "lucide-react";

interface VipTierBadgeProps {
  tier?: string | null;
  isVip?: boolean;
  notes?: string | null;
  compact?: boolean;
}

export function VipTierBadge({
  tier,
  isVip,
  notes,
  compact = false,
}: VipTierBadgeProps) {
  const normalized = (tier || "Guest").trim();
  const lower = normalized.toLowerCase();

  if (lower === "guest" && !isVip) {
    return null;
  }

  let classes =
    "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20";
  let Icon = Award;

  if (lower === "vip" || isVip) {
    if (lower === "vip") {
      classes =
        "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30";
      Icon = Crown;
    } else if (lower === "platinum") {
      classes =
        "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30";
      Icon = Sparkles;
    } else if (lower === "gold") {
      classes =
        "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
      Icon = Crown;
    }
  } else if (lower === "silver") {
    classes =
      "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30";
    Icon = Award;
  }

  return (
    <span
      title={notes || `${normalized} Loyalty Member`}
      className={`inline-flex items-center gap-1 rounded-full border font-bold ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      } ${classes}`}
    >
      <Icon className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
      {normalized}
    </span>
  );
}
