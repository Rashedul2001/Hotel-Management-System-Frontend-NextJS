"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Star, Trash2, Edit3, Check, X, BedDouble, AlertCircle, Loader2 } from "lucide-react";
import { getMyReviews, updateReview, deleteReview, type ReviewItem } from "@/lib/settings-api";
import { successToast, errorToast } from "@/components/ui/toast";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Textarea } from "@/components/ui/textarea";

interface UserReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReviewsUpdated?: () => void;
}

export function UserReviewsModal({ isOpen, onClose, onReviewsUpdated }: UserReviewsModalProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const editForm = useForm<{ rating: number; comment: string }>({
    defaultValues: { rating: 5, comment: "" },
  });
  const isSaving = editForm.formState.isSubmitting;

  useEffect(() => {
    if (isOpen) {
      loadReviews();
    } else {
      setEditingId(null);
    }
  }, [isOpen]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const data = await getMyReviews();
      setReviews(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load reviews.";
      errorToast("Unable to load reviews", msg);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (review: ReviewItem) => {
    setEditingId(review.id);
    editForm.reset({
      rating: review.rating,
      comment: review.comment,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    editForm.reset({ rating: 5, comment: "" });
  };

  const handleSaveEdit = async (reviewId: number, values: { rating: number; comment: string }) => {
    if (!values.comment.trim()) {
      errorToast("Comment required", "Please provide a review comment.");
      return;
    }

    try {
      const updated = await updateReview(reviewId, {
        rating: values.rating,
        comment: values.comment.trim(),
      });

      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, rating: updated.rating, comment: updated.comment } : r))
      );
      successToast("Review updated", "Your rating and comment have been updated on the room.");
      cancelEdit();
      onReviewsUpdated?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update review.";
      errorToast("Update failed", msg);
    }
  };

  const handleDelete = (reviewId: number) => {
    setConfirmDeleteId(reviewId);
  };

  const confirmDeleteReview = async () => {
    if (confirmDeleteId === null) return;
    const reviewId = confirmDeleteId;
    setDeletingId(reviewId);
    try {
      await deleteReview(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setConfirmDeleteId(null);
      successToast("Review deleted", "Your review has been removed and room rating was recalculated.");
      onReviewsUpdated?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete review.";
      errorToast("Delete failed", msg);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-2xl sm:max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-2xl overflow-hidden p-0 gap-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/30">
          <div>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Star className="size-5 text-amber-500 fill-amber-500" />
              My Room Reviews
            </DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage your ratings and feedback. Changes directly update the room&apos;s live rating.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground font-medium">Loading your reviews...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="size-14 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
                <Star className="size-7" />
              </div>
              <h3 className="font-semibold text-foreground text-base">No reviews yet</h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                You haven't submitted any room reviews yet. Once you complete a stay, share your experience to help fellow travelers!
              </p>
              <Link
                href="/rooms"
                onClick={onClose}
                className="mt-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition"
              >
                Browse hotel rooms
              </Link>
            </div>
          ) : (
            reviews.map((review) => {
              const isEditing = editingId === review.id;
              const isDeleting = deletingId === review.id;
              let dateStr = "";
              try {
                dateStr = format(parseISO(review.createdAt), "MMMM d, yyyy");
              } catch {
                dateStr = "Recently";
              }

              return (
                <div
                  key={review.id}
                  className="rounded-xl border border-border bg-background p-4 shadow-xs transition hover:border-border/80 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/rooms/${review.roomId}`}
                        className="text-sm font-bold text-foreground hover:text-primary transition flex items-center gap-1.5"
                      >
                        <BedDouble className="size-4 text-primary" />
                        {review.roomName || "Luxury Suite"}
                      </Link>
                      <time className="text-[11px] text-muted-foreground block mt-0.5">{dateStr}</time>
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(review)}
                          className="size-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition"
                          title="Edit review"
                          aria-label="Edit review"
                        >
                          <Edit3 className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(review.id)}
                          disabled={isDeleting}
                          className="size-8 rounded-lg border border-border flex items-center justify-center text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition disabled:opacity-50"
                          title="Delete review"
                          aria-label="Delete review"
                        >
                          {isDeleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={editForm.handleSubmit((vals) => handleSaveEdit(review.id, vals))}
                      className="space-y-3 pt-1 border-t border-border"
                    >
                      <div>
                        <label className="text-xs font-semibold text-foreground mb-1 block">Rating</label>
                        <Controller
                          name="rating"
                          control={editForm.control}
                          render={({ field }) => (
                            <div className="flex items-center gap-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => field.onChange(star)}
                                  className="p-1 hover:scale-110 transition"
                                >
                                  <Star
                                    className={`size-5 ${
                                      star <= field.value
                                        ? "text-amber-500 fill-amber-500"
                                        : "text-muted-foreground/30 hover:text-amber-400"
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="text-xs text-muted-foreground ml-2">
                                {field.value} of 5 stars
                              </span>
                            </div>
                          )}
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-foreground mb-1 block">Your Feedback</label>
                        <Textarea
                          rows={3}
                          {...editForm.register("comment", { required: true })}
                          className="w-full rounded-lg border border-border bg-background p-2.5 text-xs md:text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 resize-none"
                          placeholder="Tell us about your stay..."
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={isSaving}
                          className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="size-3 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Check className="size-3" />
                              Save Changes
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div>
                      <div className="flex items-center gap-1 mb-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`size-3.5 ${
                              star <= review.rating
                                ? "text-amber-500 fill-amber-500"
                                : "text-muted-foreground/30"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {review.comment}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-3 bg-muted/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-xs font-semibold hover:bg-secondary/80 transition"
          >
            Close
          </button>
        </div>
      </DialogContent>
      <ConfirmModal
        isOpen={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={confirmDeleteReview}
        isLoading={deletingId !== null}
        title="Delete Guest Review"
        description="Are you sure you want to delete this review? This will recalculate the room's average rating."
      />
    </Dialog>
  );
}
