"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, MessageSquare, Quote, Star } from "lucide-react";

import { getBestReviews, type ReviewItem } from "@/lib/settings-api";

export function TestimonialsSection() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadReviews() {
      try {
        setLoading(true);
        // Fetch up to 15 real best reviews with comments
        const data = await getBestReviews(15);
        if (isMounted && Array.isArray(data) && data.length > 0) {
          // Keep only reviews that have actual comments
          const validReviews = data.filter(
            (r) => r.comment && r.comment.trim().length > 0
          );
          setReviews(validReviews);
        }
      } catch (err) {
        console.warn("[TestimonialsSection] Could not fetch best reviews from backend:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      isMounted = false;
    };
  }, []);

  // 3 reviews per slide
  const totalPages = Math.max(1, Math.ceil(reviews.length / 3));

  // Auto-advance carousel every 5.5 seconds, pause on hover
  useEffect(() => {
    if (loading || isPaused || totalPages <= 1) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % totalPages);
    }, 5500);

    return () => clearInterval(timer);
  }, [loading, isPaused, totalPages]);

  // Pick exactly 3 reviews for the current page
  const visibleReviews = useMemo(() => {
    if (reviews.length === 0) return [];
    if (reviews.length <= 3) return reviews;

    const start = currentIndex * 3;
    const pageSlice = reviews.slice(start, start + 3);

    // If last page has fewer than 3, wrap around to fill 3 items
    if (pageSlice.length < 3) {
      return [...pageSlice, ...reviews.slice(0, 3 - pageSlice.length)];
    }

    return pageSlice;
  }, [reviews, currentIndex]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + totalPages) % totalPages);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % totalPages);
  };

  return (
    <section className="bg-foreground py-24 text-background sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-[0.18em] uppercase opacity-60">
              Guestbook
            </p>

            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              The best part of a hotel is how it makes you feel.
            </h2>
          </div>

          {/* Carousel Arrows Controls */}
          {totalPages > 1 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous reviews"
                className="flex size-11 items-center justify-center rounded-full border border-background/20 bg-background/5 text-background backdrop-blur transition hover:bg-background/15 active:scale-95"
              >
                <ChevronLeft className="size-5" />
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next reviews"
                className="flex size-11 items-center justify-center rounded-full border border-background/20 bg-background/5 text-background backdrop-blur transition hover:bg-background/15 active:scale-95"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </div>

        {/* Reviews Carousel Grid */}
        <div
          className="mt-14"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {loading ? (
            <div className="grid gap-5 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="rounded-[2rem] border border-background/10 bg-background/5 p-7 animate-pulse space-y-5"
                >
                  <div className="size-8 rounded-full bg-background/10" />
                  <div className="h-4 w-24 bg-background/10 rounded" />
                  <div className="h-20 bg-background/10 rounded" />
                  <div className="h-10 bg-background/10 rounded border-t border-background/10 pt-4" />
                </div>
              ))}
            </div>
          ) : visibleReviews.length === 0 ? (
            <div className="rounded-[2rem] border border-background/10 bg-background/5 p-12 text-center text-background/70">
              <MessageSquare className="mx-auto size-8 opacity-40 mb-3" />
              <p>No verified reviews found yet. Be the first to share your experience!</p>
            </div>
          ) : (
            <div className="relative overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentIndex}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.45, ease: "easeInOut" }}
                  className="grid gap-5 md:grid-cols-3"
                >
                  {visibleReviews.map((review, index) => {
                    const stars = Math.max(1, Math.min(5, review.rating || 5));
                    const initials = (review.userName || "Verified Guest")
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    return (
                      <article
                        key={`${review.id}-${index}`}
                        className="flex flex-col justify-between rounded-[2rem] border border-background/10 bg-background/5 p-7 transition duration-300 hover:border-background/25"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <Quote className="size-8 opacity-40 text-primary" />
                            <span className="text-[11px] font-medium tracking-wider uppercase opacity-50">
                              Verified Stay
                            </span>
                          </div>

                          <div className="mt-7 flex gap-1 text-amber-400">
                            {Array.from({ length: stars }).map((_, i) => (
                              <Star key={i} className="size-4 fill-current" />
                            ))}
                          </div>

                          <p className="mt-5 text-base sm:text-lg leading-8 opacity-85 line-clamp-4 font-normal">
                            “{review.comment}”
                          </p>
                        </div>

                        <div className="mt-8 border-t border-background/10 pt-5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {review.userAvatar ? (
                              <Image
                                src={review.userAvatar}
                                alt={review.userName}
                                width={40}
                                height={40}
                                className="size-10 rounded-full object-cover shrink-0 border border-background/20"
                              />
                            ) : (
                              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background/10 font-semibold text-xs tracking-wider text-background">
                                {initials}
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="font-medium text-sm sm:text-base truncate">
                                {review.userName}
                              </p>
                              {review.roomName ? (
                                <Link
                                  href={`/rooms/${review.roomId}`}
                                  className="block text-xs opacity-60 hover:opacity-100 hover:underline transition truncate"
                                >
                                  Stayed in {review.roomName}
                                </Link>
                              ) : (
                                <p className="text-xs opacity-50">Hotel Guest</p>
                              )}
                            </div>
                          </div>

                          {review.createdAt && (
                            <span className="text-[11px] opacity-40 shrink-0">
                              {new Date(review.createdAt).toLocaleDateString(undefined, {
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* Carousel Pagination Dots */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCurrentIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    currentIndex === i
                      ? "w-8 bg-background opacity-100"
                      : "w-2 bg-background/30 hover:bg-background/60"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
