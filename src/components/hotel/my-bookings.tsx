"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import {
    AlertTriangle,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    Clock3,
    CreditCard,
    ExternalLink,
    Loader2,
    MapPin,
    MoreHorizontal,
    RefreshCw,
    Search,
    User,
    Users,
    XCircle,
    Star,
    MessageSquareQuote,
} from "lucide-react";
import { errorToast, infoToast, successToast } from "@/components/ui/toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { apiFetch } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { formatDisplayDate } from "@/lib/date-utils";
import { createReview, getMyReviews } from "@/lib/settings-api";

type BookingStatus =
    | "confirmed"
    | "pending"
    | "completed"
    | "cancelled";

type PaymentStatus =
    | "paid"
    | "pending"
    | "refunded"
    | "pay-at-hotel";

type Booking = {
    id: string;
    confirmationNumber: string;
    roomId: string;
    roomName: string;
    category: string;
    image: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    nights: number;
    guestName: string;
    guestEmail: string;
    bookingForSomeoneElse: boolean;
    total: number;
    status: BookingStatus;
    paymentStatus: PaymentStatus;
    createdAt: string;
};

type FilterTab = "current" | "upcoming" | "past" | "cancelled";

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85";

const getTodayString = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

export default function MyBookings() {
    const searchParams = useSearchParams();
    const tabParam = searchParams.get("tab");
    const reviewBookingId = searchParams.get("reviewBookingId");
    const appliedUrlQueryRef = useRef(false);

    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<FilterTab>("upcoming");
    const [search, setSearch] = useState("");
    const [menuBooking, setMenuBooking] = useState<string | null>(null);
    const [cancelBooking, setCancelBooking] = useState<Booking | null>(null);
    const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
    const [myReviews, setMyReviews] = useState<any[]>([]);
    const [payingId, setPayingId] = useState<string | null>(null);

    const handleResumePayment = async (bookingId: string) => {
        try {
            setPayingId(bookingId);
            infoToast("SSLCommerz", "Connecting to payment portal...");
            const res = await apiFetch(`/api/bookings/${bookingId}/pay`, {
                method: "POST",
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Failed to initialize payment.");
            }
            if (data.gatewayPageUrl) {
                successToast("Redirecting", "Connecting to SSLCommerz payment gateway...");
                window.location.href = data.gatewayPageUrl;
            } else {
                throw new Error("No payment URL received.");
            }
        } catch (err: any) {
            errorToast("Payment Error", err.message || "Could not resume payment. Please try again.");
            setPayingId(null);
        }
    };

    const loadBookings = useCallback(async () => {
        try {
            setLoading(true);
            const res = await apiFetch("/api/bookings/my-bookings", {
                cache: "no-store",
                headers: {
                    "Cache-Control": "no-cache",
                    Pragma: "no-cache",
                },
            });
            if (res.ok) {
                const data = await res.json();
                const mapped: Booking[] = data.map((b: any) => ({
                    id: b.id,
                    confirmationNumber: b.confirmationNumber,
                    roomId: b.roomId,
                    roomName: b.roomName,
                    category: b.roomCategory,
                    image: b.roomImage || DEFAULT_IMAGE,
                    checkIn: b.checkInDate,
                    checkOut: b.checkOutDate,
                    guests: b.guestsCount,
                    nights: b.nights,
                    guestName: b.guestName,
                    guestEmail: b.guestEmail,
                    bookingForSomeoneElse: b.isBookingForSomeoneElse,
                    total: b.totalPrice,
                    status: (b.status || "pending").toLowerCase() as BookingStatus,
                    paymentStatus: (b.paidAt ? "paid" : "pending") as PaymentStatus,
                    createdAt: b.createdAt,
                }));
                setBookings(mapped);

                let loadedReviews: any[] = [];
                try {
                    const revs = await getMyReviews();
                    loadedReviews = revs || [];
                    setMyReviews(loadedReviews);
                } catch {
                    // Ignore if reviews call fails
                }

                if (!appliedUrlQueryRef.current) {
                    if (reviewBookingId) {
                        setActiveTab("past");
                        const target = mapped.find(
                            (b) => b.id.toLowerCase() === reviewBookingId.toLowerCase()
                        );
                        if (target) {
                            const alreadyReviewed = loadedReviews.some(
                                (r) => r.bookingId === target.id || (r.roomId === target.roomId && !r.bookingId)
                            );
                            if (!alreadyReviewed) {
                                setReviewBooking(target);
                            }
                        }
                        appliedUrlQueryRef.current = true;
                    } else if (
                        tabParam === "upcoming" ||
                        tabParam === "current" ||
                        tabParam === "past" ||
                        tabParam === "cancelled"
                    ) {
                        setActiveTab(tabParam);
                        appliedUrlQueryRef.current = true;
                    } else {
                        const todayStr = getTodayString();
                        const hasCurrent = mapped.some(
                            (b) =>
                                b.status !== "cancelled" &&
                                b.status !== "completed" &&
                                b.checkIn.slice(0, 10) <= todayStr &&
                                b.checkOut.slice(0, 10) >= todayStr
                        );
                        const hasUpcoming = mapped.some(
                            (b) =>
                                b.status !== "cancelled" &&
                                b.status !== "completed" &&
                                b.checkIn.slice(0, 10) > todayStr
                        );
                        if (hasCurrent && !hasUpcoming) {
                            setActiveTab("current");
                        }
                    }
                }
            } else {
                try {
                    const revs = await getMyReviews();
                    setMyReviews(revs || []);
                } catch {
                    // Ignore if reviews call fails
                }
            }
        } catch (err) {
            console.error("Failed to load user bookings:", err);
        } finally {
            setLoading(false);
        }
    }, [tabParam, reviewBookingId]);

    const todayStr = useMemo(() => getTodayString(), []);

    const isCurrentStay = useCallback(
        (booking: Booking) => {
            if (booking.status === "cancelled" || booking.status === "completed") return false;
            const inDate = booking.checkIn.slice(0, 10);
            const outDate = booking.checkOut.slice(0, 10);
            return inDate <= todayStr && outDate >= todayStr;
        },
        [todayStr]
    );

    const isUpcomingStay = useCallback(
        (booking: Booking) => {
            if (booking.status === "cancelled" || booking.status === "completed") return false;
            const inDate = booking.checkIn.slice(0, 10);
            return inDate > todayStr;
        },
        [todayStr]
    );

    const isPastStay = useCallback(
        (booking: Booking) => {
            if (booking.status === "cancelled") return false;
            if (booking.status === "completed") return true;
            const outDate = booking.checkOut.slice(0, 10);
            return outDate < todayStr;
        },
        [todayStr]
    );

    useEffect(() => {
        loadBookings();
    }, [loadBookings]);

    const filteredBookings = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        return bookings.filter((booking) => {
            const matchesSearch =
                !normalizedSearch ||
                booking.roomName.toLowerCase().includes(normalizedSearch) ||
                booking.confirmationNumber
                    .toLowerCase()
                    .includes(normalizedSearch) ||
                booking.guestName.toLowerCase().includes(normalizedSearch);

            if (!matchesSearch) return false;

            if (activeTab === "current") {
                return isCurrentStay(booking);
            }

            if (activeTab === "upcoming") {
                return isUpcomingStay(booking);
            }

            if (activeTab === "past") {
                return isPastStay(booking);
            }

            return booking.status === "cancelled";
        });
    }, [bookings, activeTab, search, isCurrentStay, isUpcomingStay, isPastStay]);

    const counts = useMemo(() => {
        return {
            current: bookings.filter((b) => isCurrentStay(b)).length,
            upcoming: bookings.filter((b) => isUpcomingStay(b)).length,
            past: bookings.filter((b) => isPastStay(b)).length,
            cancelled: bookings.filter((b) => b.status === "cancelled").length,
        };
    }, [bookings, isCurrentStay, isUpcomingStay, isPastStay]);

    const formatDate = (date: string) => {
        return formatDisplayDate(date);
    };

    const getStatus = (status: BookingStatus) => {
        switch (status) {
            case "confirmed":
                return {
                    label: "Confirmed",
                    className:
                        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                    icon: CheckCircle2,
                };

            case "pending":
                return {
                    label: "Pending",
                    className:
                        "bg-amber-500/10 text-amber-700 dark:text-amber-400",
                    icon: Clock3,
                };

            case "completed":
                return {
                    label: "Completed",
                    className:
                        "bg-secondary text-secondary-foreground",
                    icon: CheckCircle2,
                };

            case "cancelled":
                return {
                    label: "Cancelled",
                    className:
                        "bg-destructive/10 text-destructive",
                    icon: XCircle,
                };
        }
    };

    const getPaymentLabel = (status: PaymentStatus) => {
        switch (status) {
            case "paid":
                return "Paid in full (SSLCommerz)";
            case "pending":
                return "Pending payment";
            case "refunded":
                return "Refunded";
            case "pay-at-hotel":
                return "Pay at hotel";
        }
    };

    return (
        <main className="min-h-screen bg-background">
            <div className="hotel-container py-8 sm:py-12">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Account reservations
                        </p>

                        <h1 className="hotel-display mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
                            My bookings
                        </h1>

                        <p className="mt-2 text-muted-foreground">
                            Manage your stays, view reservation codes, and review invoice details in BDT.
                        </p>
                    </div>

                    <Link
                        href="/rooms"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:opacity-90 self-start sm:self-auto"
                    >
                        Book another room
                        <ArrowRight className="size-4" />
                    </Link>
                </div>

                {/* Filters */}
                <div className="mt-8 flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                    {/* Tabs */}
                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
                        <TabsList className="h-auto flex-wrap gap-2 bg-transparent p-0">
                            {(
                                [
                                    { key: "current", label: "Current Stay" },
                                    { key: "upcoming", label: "Upcoming" },
                                    { key: "past", label: "Past stays" },
                                    { key: "cancelled", label: "Cancelled" },
                                ] as const
                            ).map((tab) => (
                                <TabsTrigger
                                    key={tab.key}
                                    value={tab.key}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground data-active:bg-primary data-active:text-primary-foreground"
                                >
                                    {tab.label}
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-xs ${
                                            activeTab === tab.key
                                                ? "bg-primary-foreground/20 text-primary-foreground"
                                                : "bg-background text-muted-foreground"
                                        }`}
                                    >
                                        {counts[tab.key]}
                                    </span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>

                    {/* Search */}
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by room or code..."
                            className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-4 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>
                </div>

                {/* Content */}
                {loading ? (
                    <div className="flex min-h-[40vh] items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="size-8 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">
                                Loading your bookings...
                            </p>
                        </div>
                    </div>
                ) : filteredBookings.length === 0 ? (
                    <div className="mt-12 rounded-3xl border border-dashed border-border p-12 text-center">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                            <CalendarDays className="size-6" />
                        </div>

                        <h2 className="mt-4 text-xl font-semibold">
                            No reservations found
                        </h2>

                        <p className="mt-2 text-sm text-muted-foreground">
                            {search
                                ? "No bookings match your search query."
                                : activeTab === "current"
                                ? "You have no active in-house stays at the hotel today."
                                : activeTab === "upcoming"
                                ? "You have no upcoming stays booked right now."
                                : activeTab === "past"
                                ? "You have no past completed stays."
                                : "You have no cancelled bookings."}
                        </p>

                        <div className="mt-6 flex justify-center gap-3">
                            {search ? (
                                <button
                                    type="button"
                                    onClick={() => setSearch("")}
                                    className="h-10 rounded-xl border border-border px-4 text-sm font-medium hover:bg-secondary"
                                >
                                    Clear search
                                </button>
                            ) : (
                                <Link
                                    href="/rooms"
                                    className="h-10 inline-flex items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
                                >
                                    Explore rooms & suites
                                </Link>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="mt-8 grid gap-6">
                        {filteredBookings.map((booking) => {
                            const status = getStatus(booking.status);
                            const StatusIcon = status.icon;
                            const isCurrent = isCurrentStay(booking);
                            const isUpcoming = isUpcomingStay(booking);
                            const isPast = isPastStay(booking);

                            return (
                                <article
                                    key={booking.id}
                                    className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:shadow-md"
                                >
                                    <div className="grid md:grid-cols-[280px_1fr]">
                                        {/* Image */}
                                        <div className="relative h-56 md:h-full">
                                            <Image
                                                src={booking.image}
                                                alt={booking.roomName}
                                                fill
                                                className="object-cover"
                                                sizes="(max-width: 768px) 100vw, 280px"
                                            />
                                            <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent md:hidden" />
                                            <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur">
                                                {booking.category}
                                            </span>
                                            {isCurrent && (
                                                <span className="absolute right-3 top-3 rounded-full bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider shadow-sm">
                                                    In-House
                                                </span>
                                            )}
                                        </div>

                                        {/* Details */}
                                        <div className="flex flex-col justify-between p-5 sm:p-6">
                                            <div>
                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                    <div>
                                                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                            {booking.confirmationNumber}
                                                        </span>
                                                        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                                                            {booking.roomName}
                                                        </h2>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        {isCurrent && (
                                                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                                <CheckCircle2 className="size-3.5" />
                                                                Current Stay
                                                            </span>
                                                        )}
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                                                        >
                                                            <StatusIcon className="size-3.5" />
                                                            {status.label}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Meta */}
                                                <div className="mt-4 grid gap-3 border-y border-border py-4 text-xs sm:grid-cols-3">
                                                    <div>
                                                        <p className="text-muted-foreground">
                                                            Check-in
                                                        </p>
                                                        <p className="mt-1 font-medium">
                                                            {formatDate(booking.checkIn)}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-muted-foreground">
                                                            Check-out
                                                        </p>
                                                        <p className="mt-1 font-medium">
                                                            {formatDate(booking.checkOut)}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-muted-foreground">
                                                            Guest & stay
                                                        </p>
                                                        <p className="mt-1 font-medium">
                                                            {booking.guestName} ({booking.nights}N, {booking.guests}G)
                                                        </p>
                                                        {booking.bookingForSomeoneElse && (
                                                            <span className="text-[10px] text-primary">
                                                                Booked for someone else
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Footer */}
                                            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                                                <div>
                                                    <p className="text-xs text-muted-foreground">
                                                        Total Amount (BDT)
                                                    </p>
                                                    <p className="text-xl font-bold text-foreground">
                                                        {formatCurrency(booking.total)}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        {getPaymentLabel(booking.paymentStatus)}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    {booking.status === "pending" && (
                                                        <button
                                                            type="button"
                                                            disabled={payingId === booking.id}
                                                            onClick={() => handleResumePayment(booking.id)}
                                                            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                                                        >
                                                            {payingId === booking.id ? (
                                                                <>
                                                                    <Loader2 className="size-3.5 animate-spin" />
                                                                    Connecting...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <CreditCard className="size-3.5" />
                                                                    Pay Now
                                                                </>
                                                            )}
                                                        </button>
                                                    )}

                                                    {/* In-House Quick Link to Room Service */}
                                                    {isCurrent && (
                                                        <Link
                                                            href="/profile"
                                                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 text-xs font-semibold text-primary transition hover:bg-primary/20"
                                                        >
                                                            Room Folio
                                                        </Link>
                                                    )}

                                                    {/* Cancellation option for Upcoming or pending stays */}
                                                    {isUpcoming && booking.status === "confirmed" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setCancelBooking(booking)}
                                                            className="h-10 rounded-xl border border-destructive/30 px-3 text-xs font-medium text-destructive transition hover:bg-destructive/10"
                                                        >
                                                            Cancel
                                                        </button>
                                                    )}

                                                    {/* Review Functionality for Past / Checked-out Stays */}
                                                    {isPast && booking.status !== "cancelled" && (
                                                        (() => {
                                                            const existingReview = myReviews.find(
                                                                (r) => r.bookingId === booking.id || (r.roomId === booking.roomId && !r.bookingId)
                                                            );
                                                            return existingReview ? (
                                                                <span className="inline-flex h-10 items-center gap-1 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                                                    <Star className="size-3.5 fill-amber-500 text-amber-500" />
                                                                    Reviewed ({existingReview.rating}★)
                                                                </span>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setReviewBooking(booking)}
                                                                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 px-3.5 text-xs font-semibold text-primary transition shadow-xs cursor-pointer"
                                                                >
                                                                    <Star className="size-3.5 fill-amber-500 text-amber-500" />
                                                                    Review Stay
                                                                </button>
                                                            );
                                                        })()
                                                    )}

                                                    <Link
                                                        href={`/bookings/${booking.id}`}
                                                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                                                    >
                                                        View details
                                                        <ChevronRight className="size-4" />
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Cancel Booking Modal */}
            {cancelBooking && (
                <CancelBookingModal
                    booking={cancelBooking}
                    onClose={() => setCancelBooking(null)}
                    onSuccess={() => {
                        setCancelBooking(null);
                        loadBookings();
                    }}
                />
            )}

            {/* Review Stay Modal for Past / Checked-out Stays */}
            {reviewBooking && (
                <ReviewStayModal
                    booking={reviewBooking}
                    onClose={() => setReviewBooking(null)}
                    onSuccess={() => {
                        setReviewBooking(null);
                        loadBookings();
                    }}
                />
            )}
        </main>
    );
}

function ReviewStayModal({
    booking,
    onClose,
    onSuccess,
}: {
    booking: Booking;
    onClose: () => void;
    onSuccess: () => void;
}) {
    const [hoverRating, setHoverRating] = useState(0);
    const [error, setError] = useState("");

    const {
        control,
        register,
        watch,
        handleSubmit,
        formState: { isSubmitting },
    } = useForm<{ rating: number; comment: string }>({
        defaultValues: {
            rating: 5,
            comment: "",
        },
    });

    const rating = watch("rating");
    const comment = watch("comment");

    const ratingLabels: Record<number, string> = {
        1: "1 - Disappointing",
        2: "2 - Fair",
        3: "3 - Good",
        4: "4 - Very Good",
        5: "5 - Exceptional!",
    };

    const activeStarValue = hoverRating || rating;

    const onSubmitReview = async (values: { rating: number; comment: string }) => {
        if (values.comment.trim().length < 5) {
            setError("Please write at least 5 characters sharing your experience.");
            return;
        }

        try {
            setError("");
            await createReview({
                roomId: booking.roomId,
                bookingId: booking.id,
                rating: values.rating,
                comment: values.comment.trim(),
            });
            successToast("Review Published", "Thank you for sharing your review with other guests!");
            onSuccess();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to submit review.");
        }
    };

    return (
        <Dialog open onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
            <DialogContent
                showCloseButton={false}
                className="w-full max-w-lg sm:max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 gap-0"
            >
                <div className="flex items-center justify-between border-b border-border pb-4">
                    <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                            <Star className="size-3.5 fill-amber-500 text-amber-500" />
                            Guest Stay Feedback
                        </div>
                        <DialogTitle className="text-xl font-bold mt-1 text-foreground">Review Your Stay</DialogTitle>
                        <p className="text-xs text-muted-foreground">
                            {booking.roomName} • Ref: {booking.confirmationNumber}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label="Close review modal"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmitReview)} className="space-y-4">
                    {/* Star Rating Selector */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                            How would you rate your stay?
                        </label>

                        <Controller
                            name="rating"
                            control={control}
                            render={({ field }) => (
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => field.onChange(star)}
                                                onMouseEnter={() => setHoverRating(star)}
                                                onMouseLeave={() => setHoverRating(0)}
                                                className="p-1 text-2xl transition hover:scale-110 focus:outline-none"
                                            >
                                                <Star
                                                    className={`size-7 ${
                                                        star <= activeStarValue
                                                            ? "fill-amber-400 text-amber-400"
                                                            : "text-muted-foreground/30 fill-muted/20"
                                                    }`}
                                                />
                                            </button>
                                        ))}
                                    </div>

                                    <span className="text-xs font-bold text-foreground ml-2 px-2.5 py-1 rounded-lg bg-muted">
                                        {ratingLabels[activeStarValue] || ""}
                                    </span>
                                </div>
                            )}
                        />
                    </div>

                    {/* Review Comment */}
                    <div>
                        <div className="flex justify-between items-center mb-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Your Review &amp; Comments *
                            </label>
                            <span className="text-[11px] text-muted-foreground">
                                {comment.length}/2000
                            </span>
                        </div>
                        <Textarea
                            required
                            rows={4}
                            maxLength={2000}
                            placeholder="Tell future guests about the room comfort, amenities, hospitality, cleanliness, and view..."
                            {...register("comment")}
                            className="w-full rounded-2xl border border-border bg-background p-3.5 text-xs md:text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-primary leading-relaxed"
                        />
                    </div>

                    {error && (
                        <p className="text-xs text-destructive bg-destructive/10 p-2.5 rounded-xl">
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 pt-3 border-t border-border">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="h-10 rounded-xl border border-border px-4 text-xs font-medium hover:bg-muted"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    Publishing Review...
                                </>
                            ) : (
                                "Submit Review"
                            )}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CancelBookingModal({
    booking,
    onClose,
    onSuccess,
}: {
    booking: Booking;
    onClose: () => void;
    onSuccess: () => void;
}) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [refundResult, setRefundResult] = useState<{
        refundPercentage: number;
        refundAmount: number;
        policyNote: string;
    } | null>(null);

    // Calculate days before check-in for dynamic cancellation policy
    const checkInDate = new Date(booking.checkIn);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    checkInDate.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((checkInDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    const isFullRefund = diffDays >= 7;
    const isPartialRefund = diffDays >= 3 && diffDays < 7;
    const isNoRefund = diffDays < 3;
    const refundPercentage = isFullRefund ? 100 : isPartialRefund ? 50 : 0;
    const refundAmount = isFullRefund ? booking.total : isPartialRefund ? Math.round(booking.total * 0.5) : 0;
    const cancellationFee = booking.total - refundAmount;

    const handleCancel = async () => {
        try {
            setSubmitting(true);
            setError("");
            const res = await apiFetch(`/api/bookings/${booking.id}/cancel`, {
                method: "POST",
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Could not cancel booking.");
            }
            const processedRefundAmount = data.refundAmount !== undefined ? data.refundAmount : refundAmount;
            const processedRefundPercentage = data.refundPercentage !== undefined ? data.refundPercentage : refundPercentage;
            setRefundResult({
                refundPercentage: processedRefundPercentage,
                refundAmount: processedRefundAmount,
                policyNote: data.policyNote || `Refund of ৳${processedRefundAmount.toLocaleString()} processed.`,
            });
            successToast("Reservation Cancelled", data.policyNote || `Refund of ৳${processedRefundAmount.toLocaleString()} approved.`);
        } catch (err: any) {
            console.error("Cancellation error:", err);
            setError(err.message || "Failed to cancel booking.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => { if (!open && !submitting) onClose(); }}>
            <DialogContent
                showCloseButton={false}
                className="w-full max-w-lg sm:max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl gap-4"
            >
                <DialogTitle className="sr-only">
                    {refundResult ? "Refund Processed" : "Cancel Reservation"}
                </DialogTitle>
                {refundResult ? (
                    <div className="space-y-5 text-center">
                        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-10" />
                        </div>

                        <div className="space-y-1">
                            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                                Refund Processed &amp; Reservation Cancelled
                            </span>
                            <h3 className="text-2xl font-bold text-foreground">
                                {refundResult.refundAmount > 0 ? "Refund Approved & Dispatched" : "Cancellation Confirmed"}
                            </h3>
                            <p className="text-xs text-muted-foreground font-mono">
                                Ref: {booking.confirmationNumber} • {booking.roomName}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-3 text-left">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">Original Total:</span>
                                <span className="font-semibold text-foreground">{formatCurrency(booking.total)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm border-t border-border pt-2">
                                <span className="text-muted-foreground">Refund Status:</span>
                                <span className={`font-bold ${refundResult.refundAmount > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                                    ৳{refundResult.refundAmount.toLocaleString()} ({refundResult.refundPercentage}%)
                                </span>
                            </div>
                            {booking.total - refundResult.refundAmount > 0 && (
                                <div className="flex justify-between items-center text-xs text-muted-foreground">
                                    <span>Cancellation / Holding Fee:</span>
                                    <span>৳{(booking.total - refundResult.refundAmount).toLocaleString()}</span>
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-800 dark:text-emerald-300 text-left">
                            <p className="font-semibold mb-1">Gateway: SSLCommerz Automated Refund</p>
                            <p className="leading-relaxed opacity-90">
                                {refundResult.refundAmount > 0
                                    ? `A refund of ৳${refundResult.refundAmount.toLocaleString()} has been transmitted to your original payment channel via SSLCommerz. Please allow 3 to 5 business days for bank settlement. A confirmation notification has also been delivered to your profile.`
                                    : "Cancellation completed. Per Hotel Velora policy (less than 3 days prior to check-in), this cancellation is not eligible for a monetary refund."}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                onSuccess();
                            }}
                            className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition shadow-sm"
                        >
                            Acknowledge &amp; View Cancelled Bookings
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="text-xl font-bold text-foreground">Cancel Reservation</h3>
                            <span className="text-xs font-mono font-semibold text-muted-foreground">
                                {booking.confirmationNumber}
                            </span>
                        </div>

                        <p className="text-sm text-muted-foreground leading-relaxed">
                            Are you sure you want to cancel your stay at{" "}
                            <strong className="text-foreground">{booking.roomName}</strong>?
                        </p>

                        {/* Dynamic Cancellation Policy Calculation Banner */}
                        <div
                            className={`rounded-2xl border p-4 space-y-2 ${
                                isFullRefund
                                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                                    : isPartialRefund
                                    ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
                                    : "bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300"
                            }`}
                        >
                            <div className="flex items-center gap-2 font-bold text-sm">
                                {isFullRefund ? (
                                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                                ) : isPartialRefund ? (
                                    <AlertTriangle className="size-4 text-amber-600 shrink-0" />
                                ) : (
                                    <XCircle className="size-4 text-rose-600 shrink-0" />
                                )}
                                <span>
                                    {isFullRefund
                                        ? `Eligible for 100% Full Refund: ৳${refundAmount.toLocaleString()}`
                                        : isPartialRefund
                                        ? `Eligible for 50% Partial Refund: ৳${refundAmount.toLocaleString()}`
                                        : `No Refund Available (0%): ৳0`}
                                </span>
                            </div>

                            <p className="text-xs leading-relaxed opacity-90">
                                {isFullRefund ? (
                                    <>
                                        Cancellation is requested <strong>{diffDays} days before check-in</strong> (7+ days required for full refund). Per Hotel Velora policy, you are entitled to a <strong>100% full refund</strong> of ৳{refundAmount.toLocaleString()}.
                                    </>
                                ) : isPartialRefund ? (
                                    <>
                                        Cancellation is requested <strong>{diffDays} days before check-in</strong> (3 to 6 days prior). Per Hotel Velora policy, <strong>50% (৳{refundAmount.toLocaleString()})</strong> is refunded and 50% (৳{cancellationFee.toLocaleString()}) is retained as a late room holding fee.
                                    </>
                                ) : (
                                    <>
                                        Cancellation is requested <strong>{diffDays <= 0 ? "today or late" : `${diffDays} day(s) before check-in`}</strong> (less than 3 days). Per Hotel Velora policy, <strong>no refund (0%)</strong> is issued; 100% is retained.
                                    </>
                                )}
                            </p>
                        </div>

                        <div className="rounded-2xl bg-muted/50 border border-border p-3 text-xs text-muted-foreground space-y-1">
                            <div className="flex justify-between">
                                <span>Original Total Amount:</span>
                                <strong className="text-foreground">{formatCurrency(booking.total)}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span>Check-In Date:</span>
                                <strong className="text-foreground">{booking.checkIn}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span>Expected Refund:</span>
                                <strong className={isFullRefund ? "text-emerald-600" : isPartialRefund ? "text-amber-600" : "text-rose-600"}>
                                    ৳{refundAmount.toLocaleString()} ({refundPercentage}%)
                                </strong>
                            </div>
                            <div className="pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                                Read our complete{" "}
                                <Link href="/terms#cancellation" target="_blank" className="text-primary underline hover:opacity-80">
                                    Cancellation &amp; Refund Terms
                                </Link>
                                .
                            </div>
                        </div>

                        {error && (
                            <p className="text-xs text-destructive font-medium">{error}</p>
                        )}

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={submitting}
                                className="h-10 rounded-xl border border-border px-4 text-sm font-medium hover:bg-secondary transition"
                            >
                                Keep Reservation
                            </button>
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={submitting}
                                className="h-10 rounded-xl bg-destructive px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
                            >
                                {submitting ? "Processing..." : `Confirm (${refundPercentage}% Refund)`}
                            </button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
