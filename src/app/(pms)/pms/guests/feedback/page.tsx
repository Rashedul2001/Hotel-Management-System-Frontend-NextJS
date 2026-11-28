"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquareQuote, RefreshCw, Star } from "lucide-react";
import { getGuestFeedback, type GuestFeedbackResponse } from "@/lib/guests-api";
import { Button } from "@/components/ui/button";

export default function GuestFeedbackPage() {
  const [data, setData] = useState<GuestFeedbackResponse | null>(null);
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const loadFeedback = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getGuestFeedback(minRating);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [minRating]);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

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

        <Button variant="outline" size="sm" onClick={loadFeedback} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Average Rating</span>
          <p className="text-2xl font-black text-amber-500 mt-1 flex items-center gap-1.5">
            {data?.averageRating?.toFixed(2) || "0.00"} <Star className="w-5 h-5 fill-amber-500" />
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Total Verified Reviews</span>
          <p className="text-2xl font-black text-foreground mt-1">{data?.totalReviews ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground mr-1">Filter:</span>
          {[undefined, 5, 4, 3].map((r) => (
            <button
              key={String(r)}
              type="button"
              onClick={() => setMinRating(r)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                minRating === r ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {r ? `${r}+ ★` : "All"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading reviews...</div>
      ) : !data || data.reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No guest feedback found matching this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {data.reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-border bg-card p-5 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-foreground">{rev.userName}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    Room #{rev.roomNumber} ({rev.roomCategory})
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-xs font-bold">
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
