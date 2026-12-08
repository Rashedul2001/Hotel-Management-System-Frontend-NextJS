"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquareQuote, RefreshCw, Search, Star } from "lucide-react";
import { getGuestFeedback, type GuestFeedbackResponse } from "@/lib/guests-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const RATING_PILLS: Array<{ value: number | undefined; label: string }> = [
  { value: undefined, label: "All Ratings" },
  { value: 5, label: "5 ★" },
  { value: 4, label: "4 ★" },
  { value: 3, label: "3 ★" },
  { value: 2, label: "2 ★" },
  { value: 1, label: "1 ★" },
];

export default function GuestFeedbackPage() {
  const [data, setData] = useState<GuestFeedbackResponse | null>(null);
  const [selectedRating, setSelectedRating] = useState<number | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadFeedback = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getGuestFeedback({
        rating: selectedRating,
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        search: search || undefined,
      });
      setData(res);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load guest reviews.");
    } finally {
      setLoading(false);
    }
  }, [selectedRating, selectedCategory, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadFeedback(), 120);
    return () => window.clearTimeout(t);
  }, [loadFeedback]);

  const categories = data?.categories ?? [];
  const ratingCounts = data?.ratingCounts ?? {};
  const totalReviews = data?.totalReviews ?? 0;
  const filteredCount = data?.filteredCount ?? data?.reviews.length ?? 0;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <MessageSquareQuote className="h-4 w-4" /> Guest Experience
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Guest Feedback &amp; Reviews
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Monitor verified stay ratings and post-checkout room reviews across all hotel categories.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadFeedback()}
          disabled={loading}
          className="rounded-xl gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {/* KPIs + Exact Star Filter Pills */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Overall Hotel Rating</span>
          <p className="text-2xl font-black text-amber-500 mt-1 flex items-center gap-1.5">
            {data?.averageRating?.toFixed(2) || "0.00"} <Star className="w-5 h-5 fill-amber-500" />
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Verified Reviews</span>
          <p className="text-2xl font-black text-foreground mt-1">
            {filteredCount}
            {filteredCount !== totalReviews && (
              <span className="text-xs font-normal text-muted-foreground ml-1.5">
                of {totalReviews}
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Filter by Star Rating</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {RATING_PILLS.map((pill) => {
              const count =
                pill.value === undefined
                  ? totalReviews
                  : ratingCounts[String(pill.value)] ?? 0;
              const isSelected = selectedRating === pill.value;
              return (
                <button
                  key={String(pill.value)}
                  type="button"
                  onClick={() => setSelectedRating(pill.value)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {pill.label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Tabs & Search */}
      <div className="p-3 rounded-2xl border border-border bg-card flex flex-col sm:flex-row gap-3 items-center justify-between">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full sm:w-auto">
          <TabsList className="h-auto bg-transparent p-0 flex flex-wrap gap-1.5">
            <TabsTrigger
              value="all"
              className="h-auto flex-none px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
            >
              All Categories
            </TabsTrigger>
            {categories.map((cat) => (
              <TabsTrigger
                key={cat}
                value={cat}
                className="h-auto flex-none px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
              >
                {cat}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search guest, room #, comment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-xl text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading reviews...</div>
      ) : !data || data.reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground space-y-3">
          <p>No guest feedback found matching this filter.</p>
          {(selectedRating !== undefined || selectedCategory !== "all" || search.trim()) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedRating(undefined);
                setSelectedCategory("all");
                setSearch("");
              }}
            >
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {data.reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-border bg-card p-5 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-foreground">{rev.userName}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    Room #{rev.roomNumber} ({rev.roomCategory})
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold shrink-0">
                  {rev.rating} ★
                </span>
              </div>
              <p className="text-sm text-foreground/90">{rev.comment}</p>
              <span className="text-[11px] text-muted-foreground block">
                Submitted {new Date(rev.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
