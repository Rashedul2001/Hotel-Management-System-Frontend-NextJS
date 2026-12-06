"use client";

import { cn } from "@/lib/utils";

interface HeroLoadingSkeletonProps {
  /** True while image is loading; immediately unmounts the glowlight sweep once false. */
  isLoading: boolean;
  /** Keeps theme base visible briefly during the 700ms image fade-in. */
  visible?: boolean;
  className?: string;
}

/**
 * Full-bleed loading skeleton matching Velora's website palette (emerald, warm ivory,
 * and champagne accents) with a diagonal corner-to-corner glowlight sweep shown strictly
 * during the loading state.
 */
export function HeroLoadingSkeleton({
  isLoading,
  visible = true,
  className,
}: HeroLoadingSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "velora-hero-skeleton pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ease-out",
        visible ? "opacity-100" : "opacity-0",
        className
      )}
    >
      {isLoading && <div className="velora-hero-glowbar" />}
    </div>
  );
}
