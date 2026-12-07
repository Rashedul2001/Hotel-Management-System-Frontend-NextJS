"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Info,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Users,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { errorToast, infoToast, successToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import type { Room } from "@/types/room";
import { getOfferById, getActiveOffers, type OfferItem } from "@/lib/settings-api";
import { getCheckoutLoyaltyQuote, type LoyaltyCheckoutQuote } from "@/lib/loyalty-api";
import { useAuth } from "@/providers/AuthContext";
import { useAuthModal } from "@/providers/auth-modal-context";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import {
  formatDateToDDMMYYYY,
  parseDateString,
  validateStayDates,
} from "@/lib/date-utils";
import { startOfDay, isBefore, isSameDay, addDays, format } from "date-fns";

type Props = {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  initialError?: string;
  offerId?: string;
};

const DEFAULT_ROOM_IMAGE =
  "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85";

export default function CheckoutPage({
  roomId,
  checkIn: initialCheckIn,
  checkOut: initialCheckOut,
  guests: initialGuests,
  initialError = "",
  offerId,
}: Props) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { openLogin } = useAuthModal();

  const [room, setRoom] = useState<Room | null>(null);
  const [appliedOffer, setAppliedOffer] = useState<OfferItem | null>(null);
  const [loyaltyQuote, setLoyaltyQuote] = useState<LoyaltyCheckoutQuote | null>(null);
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Dates & Guests
  const [checkInDate, setCheckInDate] = useState<Date | undefined>(() =>
    parseDateString(initialCheckIn)
  );
  const [checkOutDate, setCheckOutDate] = useState<Date | undefined>(() =>
    parseDateString(initialCheckOut)
  );
  const [guests, setGuests] = useState(initialGuests || 1);

  const handleCheckInChange = (date: Date | undefined) => {
    if (date) {
      const today = startOfDay(new Date());
      if (isBefore(date, today)) {
        errorToast("Invalid Date", "Check-in date cannot be in the past.");
        return;
      }
      if (checkOutDate && (isBefore(checkOutDate, date) || isSameDay(checkOutDate, date))) {
        errorToast("Invalid Date", "Check-out date must be after check-in date.");
        setCheckOutDate(addDays(date, 1));
      } else if (!checkOutDate) {
        setCheckOutDate(addDays(date, 1));
      }
    }
    setCheckInDate(date);
  };

  const handleCheckOutChange = (date: Date | undefined) => {
    if (date) {
      const today = startOfDay(new Date());
      if (isBefore(date, today)) {
        errorToast("Invalid Date", "Check-out date cannot be in the past.");
        return;
      }
      if (checkInDate && (isBefore(date, checkInDate) || isSameDay(date, checkInDate))) {
        errorToast("Invalid Date", "Check-out date must be after check-in date.");
        return;
      }
    }
    setCheckOutDate(date);
  };

  // Guest & booking form state managed by react-hook-form
  const {
    register: registerBooking,
    control: bookingControl,
    handleSubmit: handleBookingSubmit,
    setValue: setBookingValue,
    watch: watchBooking,
    formState: { errors: bookingErrors },
  } = useForm<{
    bookingForSomeoneElse: boolean;
    fullName: string;
    nidNumber: string;
    email: string;
    phone: string;
    specialRequests: string;
    arrivalTime: string;
    acceptTerms: boolean;
  }>({
    defaultValues: {
      bookingForSomeoneElse: false,
      fullName: "",
      nidNumber: "",
      email: "",
      phone: "",
      specialRequests: "",
      arrivalTime: "",
      acceptTerms: false,
    },
  });
  const bookingForSomeoneElse = watchBooking("bookingForSomeoneElse");
  const guestFullName = watchBooking("fullName");
  const guestNidNumber = watchBooking("nidNumber");
  const guestEmail = watchBooking("email");
  const guestPhone = watchBooking("phone");
  const specialRequestsVal = watchBooking("specialRequests");

  // Notify user via sonner toast if redirected back with a payment error
  useEffect(() => {
    if (initialError === "payment_failed") {
      errorToast("Payment Failed", "Previous payment attempt failed or was declined. Please try again.");
    } else if (initialError === "payment_expired") {
      errorToast("Reservation Expired", "The 15-minute reservation hold expired. Please initiate a new booking.");
    } else if (initialError === "payment_validation_failed") {
      errorToast("Payment Error", "Payment validation could not be completed. Please contact support if charged.");
    }
  }, [initialError]);

  // Fetch actual room data from backend
  useEffect(() => {
    let isMounted = true;
    async function loadRoom() {
      if (!roomId) {
        setLoadingRoom(false);
        return;
      }
      try {
        setLoadingRoom(true);
        const res = await apiFetch(`/api/rooms/${roomId}`);
        if (res.ok) {
          const data: Room = await res.json();
          if (isMounted) {
            setRoom(data);
            setGuests((prev) =>
              Math.min(Math.max(prev || 1, 1), data.capacity || 1)
            );
          }
        } else {
          if (isMounted) setRoom(null);
        }
      } catch (err) {
        console.error("Failed to load room for checkout:", err);
        if (isMounted) setRoom(null);
      } finally {
        if (isMounted) setLoadingRoom(false);
      }
    }

    loadRoom();
    return () => {
      isMounted = false;
    };
  }, [roomId]);

  // Fetch user profile and autofill when booking for self
  useEffect(() => {
    let isMounted = true;
    async function loadProfile() {
      if (!isAuthenticated || bookingForSomeoneElse) return;

      try {
        const res = await apiFetch("/api/profile");
        if (res.ok) {
          const profile = await res.json();
          if (isMounted) {
            const fullName = (profile.name || user?.fullName || "").trim();

            if (!guestFullName && fullName) setBookingValue("fullName", fullName);
            if (!guestNidNumber && profile.nationalId) setBookingValue("nidNumber", profile.nationalId);
            const fallbackEmail = profile.email || user?.email || "";
            if (!guestEmail && fallbackEmail) setBookingValue("email", fallbackEmail);
            if (!guestPhone && profile.phoneNumber) setBookingValue("phone", profile.phoneNumber);

            const stayPrefs: string[] = [];
            if (profile.preferredBedType) {
              stayPrefs.push(`Preferred bed: ${profile.preferredBedType}`);
            }
            if (profile.preferredFloor && profile.preferredFloor !== "No preference") {
              stayPrefs.push(`${profile.preferredFloor} floor`);
            }
            if (profile.smokingPreference && profile.smokingPreference !== "No preference") {
              stayPrefs.push(profile.smokingPreference);
            }
            if (profile.accessibilityNeeds?.trim()) {
              stayPrefs.push(`Accessibility: ${profile.accessibilityNeeds.trim()}`);
            }
            if (stayPrefs.length > 0 && !specialRequestsVal) {
              const prefSummary = `Stay preferences — ${stayPrefs.join(", ")}`;
              setBookingValue("specialRequests", prefSummary);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load profile for autofill:", err);
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [
    isAuthenticated,
    bookingForSomeoneElse,
    user,
    guestFullName,
    guestNidNumber,
    guestEmail,
    guestPhone,
    specialRequestsVal,
    setBookingValue,
  ]);

  // Handle toggling between self and other person
  const handleBookingForSomeoneElseChange = (checked: boolean) => {
    setBookingValue("bookingForSomeoneElse", checked);
    if (checked) {
      setBookingValue("fullName", "");
      setBookingValue("nidNumber", "");
      setBookingValue("email", "");
      setBookingValue("phone", "");
      infoToast("Guest Details", "Booking for someone else: please enter the guest's Full Name, NID Number, Email, and Phone Number.");
    } else {
      if (user) {
        setBookingValue("fullName", (user.fullName || "").trim());
        setBookingValue("nidNumber", "");
        setBookingValue("email", user.email || "");
        setBookingValue("phone", "");
        infoToast("Personal Details", "Switched to personal booking: profile details autofilled.");
      }
    }
  };

  useEffect(() => {
    if (!room) return;
    const targetRoomId = room.id;
    const targetCategory = (room.category || "").toLowerCase();
    let isMounted = true;

    async function verifyOffer() {
      if (offerId) {
        try {
          const offer = await getOfferById(Number(offerId));
          const applies =
            offer.isActive &&
            ((offer.roomId && offer.roomId === targetRoomId) ||
              (offer.category &&
                offer.category.toLowerCase() === targetCategory));
          if (applies && isMounted) {
            setAppliedOffer(offer);
            return;
          }
        } catch {
          // Fallback to active offers
        }
      }

      getActiveOffers()
        .then((offers) => {
          if (!isMounted) return;
          const matching = offers.find(
            (o) =>
              o.isActive &&
              ((o.roomId && o.roomId === targetRoomId) ||
                (o.category &&
                  o.category.toLowerCase() === targetCategory))
          );
          if (matching) {
            setAppliedOffer(matching);
          }
        })
        .catch(() => {});
    }

    verifyOffer();
    return () => {
      isMounted = false;
    };
  }, [room, offerId]);

  useEffect(() => {
    if (!isAuthenticated || !room || !checkInDate || !checkOutDate || !isBefore(checkInDate, checkOutDate)) {
      return;
    }
    let active = true;
    const t = window.setTimeout(() => {
      getCheckoutLoyaltyQuote({
        roomId: room.id,
        checkInDate: format(checkInDate, "yyyy-MM-dd"),
        checkOutDate: format(checkOutDate, "yyyy-MM-dd"),
        offerId: appliedOffer?.id,
        pointsToRedeem: useLoyaltyPoints ? pointsToRedeem : 0,
      })
        .then((q) => {
          if (active) setLoyaltyQuote(q);
        })
        .catch(() => {});
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [isAuthenticated, room, checkInDate, checkOutDate, appliedOffer?.id, useLoyaltyPoints, pointsToRedeem]);

  const nights = useMemo(() => {
    if (!checkInDate || !checkOutDate) return 1;
    const diff = checkOutDate.getTime() - checkInDate.getTime();
    if (diff <= 0) return 1;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [checkInDate, checkOutDate]);

  // Whole number BDT price calculations with best-of-Offer/Tier discount + points redemption
  const pricePerNight = Math.round(room?.price || 100);
  const roomSubtotal = pricePerNight * nights;
  const offerDiscountPercentage = appliedOffer?.discountPercentage ?? 0;
  const offerDiscountAmount = Math.round((roomSubtotal * offerDiscountPercentage) / 100);
  const activeQuote = loyaltyQuote && loyaltyQuote.roomSubtotal === roomSubtotal ? loyaltyQuote : null;
  const taxes = 0;
  const total = activeQuote
    ? activeQuote.finalPayableTotal
    : Math.max(0, roomSubtotal - offerDiscountAmount + taxes);

  const formatDate = (date: Date | undefined) => {
    if (!date) return "Select date";
    return formatDateToDDMMYYYY(date);
  };

  const onCheckoutSubmit = async (formValues: {
    bookingForSomeoneElse: boolean;
    fullName: string;
    nidNumber: string;
    email: string;
    phone: string;
    specialRequests: string;
    arrivalTime: string;
    acceptTerms: boolean;
  }) => {
    if (!isAuthenticated) {
      infoToast("Sign In Required", "Please sign in or create an account to book this room.");
      openLogin();
      return;
    }

    if (!room) {
      errorToast("Room Selection", "Please select a valid room to continue.");
      return;
    }

    const isBookable =
      room.status !== "Maintenance" &&
      room.status !== "Blocked";

    if (!isBookable) {
      errorToast("Unavailable", "This room is currently out of service or unavailable for booking.");
      return;
    }

    const validation = validateStayDates(checkInDate, checkOutDate);
    if (!validation.isValid) {
      errorToast("Validation Error", validation.error || "Please select valid check-in and check-out dates.");
      return;
    }

    if (
      !formValues.fullName.trim() ||
      !formValues.nidNumber.trim() ||
      !formValues.email.trim() ||
      !formValues.phone.trim()
    ) {
      errorToast(
        "Missing Info",
        formValues.bookingForSomeoneElse
          ? "Please provide the staying guest's full name, NID number, email, and phone number."
          : "Please complete your full name, NID number, email, and contact phone number."
      );
      return;
    }

    if (!formValues.acceptTerms) {
      errorToast("Terms & Policy", "Please accept the reservation terms and policy to proceed.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        roomId: room.id,
        checkInDate: formatDateToDDMMYYYY(checkInDate),
        checkOutDate: formatDateToDDMMYYYY(checkOutDate),
        guestsCount: guests,
        offerId: appliedOffer ? appliedOffer.id : undefined,
        redeemPoints: useLoyaltyPoints && activeQuote ? activeQuote.pointsRedeemed : 0,
        bookingForSomeoneElse: formValues.bookingForSomeoneElse,
        guestFullName: formValues.fullName.trim(),
        guestNidNumber: formValues.nidNumber.trim(),
        guestEmail: formValues.email.trim(),
        guestPhone: formValues.phone.trim(),
        specialRequests: formValues.specialRequests.trim(),
        arrivalTime: formValues.arrivalTime.trim(),
      };

      const res = await apiFetch("/api/bookings", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to create reservation.");
      }

      if (data.gatewayPageUrl) {
        successToast("Reservation Lock", "15-minute hold active! Redirecting to payment...");
        window.location.href = data.gatewayPageUrl;
      } else {
        throw new Error("Payment gateway could not be initiated.");
      }
    } catch (err: unknown) {
      console.error("Booking error:", err);
      errorToast(
        "Booking Error",
        err instanceof Error ? err.message : "An unexpected error occurred. Please try again."
      );
      setSubmitting(false);
    }
  };

  if (loadingRoom) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Loading room details...
          </p>
        </div>
      </main>
    );
  }

  if (!room) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="hotel-display text-4xl font-semibold">
            Room not found
          </h1>
          <p className="mt-4 text-muted-foreground">
            We could not find the selected room. It may no longer be available.
          </p>
          <Link
            href="/rooms"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 font-medium text-primary-foreground"
          >
            <ArrowLeft className="size-4" />
            Browse all rooms
          </Link>
        </div>
      </main>
    );
  }

  const roomImage =
    room.images && room.images.length > 0
      ? room.images[0].imageUrl
      : DEFAULT_ROOM_IMAGE;

  return (
    <main className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="border-b border-border bg-background/95 backdrop-blur">
        <div className="hotel-container flex h-16 items-center justify-between">
          <Link
            href={`/rooms/${room.id}`}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to room details
          </Link>

          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <LockKeyhole className="size-4 text-emerald-500" />
            SSLCommerz 256-Bit Encrypted Checkout
          </div>
        </div>
      </header>

      <div className="hotel-container py-8 sm:py-12">
        <div className="mb-8">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              Bangladeshi Taka (BDT)
            </span>
            <span className="flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
              <Clock className="size-3.5" />
              15-Minute Hold Protection
            </span>
          </div>

          <h1 className="hotel-display mt-3 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
            Complete your reservation
          </h1>

          <p className="mt-2 max-w-2xl text-muted-foreground">
            Review your stay dates, verify guest details, and complete your
            payment securely via SSLCommerz.
          </p>
        </div>

        {/* Auth prompt if guest is not logged in */}
        {!authLoading && !isAuthenticated && (
          <div className="mb-8 flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <User className="size-5 text-primary" />
              <div>
                <p className="font-semibold text-foreground">
                  Have an account?
                </p>
                <p className="text-xs text-muted-foreground">
                  Sign in to automatically fill in your details and view this booking in your profile.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openLogin}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Sign In
            </button>
          </div>
        )}

        <form onSubmit={handleBookingSubmit(onCheckoutSubmit)}>
          <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
            {/* Left Form column */}
            <div className="space-y-6">
              {/* Stay details */}
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <CalendarDays className="size-4" />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold">Your stay details</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Confirm your check-in, check-out dates, and number of guests.
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Check-in</label>
                    <DatePicker
                      date={checkInDate}
                      onDateChange={handleCheckInChange}
                      minDate={new Date()}
                      placeholder="dd/mm/yyyy"
                      buttonClassName="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm transition justify-between"
                    />
                  </div>

                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Check-out</label>
                    <DatePicker
                      date={checkOutDate}
                      onDateChange={handleCheckOutChange}
                      minDate={checkInDate ? addDays(checkInDate, 1) : addDays(new Date(), 1)}
                      placeholder="dd/mm/yyyy"
                      buttonClassName="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm transition justify-between"
                    />
                  </div>

                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Guests</label>
                    <AppSelect
                      value={String(guests)}
                      onValueChange={(val) => setGuests(parseInt(val || "1", 10))}
                      placeholder="1 guest"
                      className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm transition justify-between"
                      options={Array.from(
                        { length: Math.max(1, room?.capacity || 1) },
                        (_, index) => {
                          const count = index + 1;
                          return {
                            value: String(count),
                            label: `${count} ${count === 1 ? "guest" : "guests"}`,
                          };
                        }
                      )}
                    />
                  </div>
                </div>
              </section>

              {/* Guest information */}
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <User className="size-4" />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold">Guest information</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Specify who will be staying in this room.
                    </p>
                  </div>
                </div>

                {/* Booking for someone else checkbox */}
                <div className="mt-6 rounded-2xl border border-border p-4 transition hover:border-primary/40">
                  <label className="flex cursor-pointer items-start gap-3">
                    <Checkbox
                      checked={bookingForSomeoneElse}
                      onCheckedChange={handleBookingForSomeoneElseChange}
                      className="mt-1"
                    />

                    <span>
                      <span className="block text-sm font-semibold text-foreground">
                        I am booking for someone else
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                        Check this box if the primary guest staying at the hotel
                        is someone other than yourself.
                      </span>
                    </span>
                  </label>
                </div>

                {bookingForSomeoneElse ? (
                  <div className="mt-4 flex gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-xs leading-5 text-amber-700 dark:text-amber-300">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    <div>
                      <p className="font-medium">Guest details required</p>
                      <p className="mt-0.5">
                        Please fill out the staying guest’s Full Name, NID Number,
                        Email, and Phone Number below so hotel reception can verify and welcome them.
                      </p>
                    </div>
                  </div>
                ) : (
                  isAuthenticated && (
                    <div className="mt-4 flex gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-xs text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      <div>
                        <p className="font-medium">Auto-filled from your profile</p>
                        <p className="mt-0.5">
                          We pre-filled your details from your account. Verify your Full Name, NID Number, Email, and Phone Number before checkout.
                        </p>
                      </div>
                    </div>
                  )
                )}

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    Full Name <span className="text-destructive">*</span>
                    <Input
                      type="text"
                      placeholder="e.g. Rashedul Hasan"
                      aria-invalid={Boolean(bookingErrors.fullName)}
                      {...registerBooking("fullName", { required: "Full Name is required" })}
                      className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    NID Number <span className="text-destructive">*</span>
                    <Input
                      type="text"
                      placeholder="e.g. 19901234567890"
                      aria-invalid={Boolean(bookingErrors.nidNumber)}
                      {...registerBooking("nidNumber", { required: "NID Number is required" })}
                      className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Email address <span className="text-destructive">*</span>
                    <div className="relative mt-2">
                      <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="guest@example.com"
                        aria-invalid={Boolean(bookingErrors.email)}
                        {...registerBooking("email", { required: "Email is required" })}
                        className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                  </label>

                  <label className="text-sm font-medium">
                    Phone number <span className="text-destructive">*</span>
                    <div className="relative mt-2">
                      <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="tel"
                        placeholder="+880 1XXXXXXXXX"
                        aria-invalid={Boolean(bookingErrors.phone)}
                        {...registerBooking("phone", { required: "Phone number is required" })}
                        className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                  </label>
                </div>
              </section>

              {/* Arrival & Requests */}
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
                <h2 className="text-lg font-semibold">Arrival & special requests</h2>

                <div className="mt-6 grid gap-5">
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Estimated arrival time (BD AM/PM)</label>
                    <Controller
                      name="arrivalTime"
                      control={bookingControl}
                      render={({ field }) => (
                        <AppSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="Select expected arrival time"
                          className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm transition justify-between"
                          options={[
                            { value: "12:00 AM – 6:00 AM", label: "12:00 AM – 6:00 AM (Early Morning)" },
                            { value: "6:00 AM – 8:00 AM", label: "6:00 AM – 8:00 AM" },
                            { value: "8:00 AM – 10:00 AM", label: "8:00 AM – 10:00 AM" },
                            { value: "10:00 AM – 12:00 PM", label: "10:00 AM – 12:00 PM" },
                            { value: "12:00 PM – 2:00 PM", label: "12:00 PM – 2:00 PM" },
                            { value: "2:00 PM – 4:00 PM", label: "2:00 PM – 4:00 PM" },
                            { value: "4:00 PM – 6:00 PM", label: "4:00 PM – 6:00 PM" },
                            { value: "6:00 PM – 8:00 PM", label: "6:00 PM – 8:00 PM" },
                            { value: "8:00 PM – 10:00 PM", label: "8:00 PM – 10:00 PM" },
                            { value: "10:00 PM – 12:00 AM", label: "10:00 PM – 12:00 AM" },
                          ]}
                        />
                      )}
                    />
                  </div>

                  <label className="text-sm font-medium">
                    Special requests (Optional)
                    <Textarea
                      rows={3}
                      placeholder="e.g. Quiet room, late check-in, extra towels..."
                      {...registerBooking("specialRequests")}
                      className="mt-2 w-full resize-none rounded-xl border border-input bg-background px-3 py-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                </div>
              </section>

              {/* VIP & Loyalty Rewards Redemption */}
              {isAuthenticated && activeQuote && (
                <section className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        {activeQuote.isVip ? <Crown className="size-4" /> : <Award className="size-4" />}
                      </div>
                      <div>
                        <h2 className="text-lg font-semibold">Velora Rewards &amp; Points</h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {activeQuote.loyaltyTier} Member ({activeQuote.membershipNumber || "Active"}) • Balance:{" "}
                          <span className="font-semibold text-foreground">
                            {activeQuote.availablePoints.toLocaleString()} pts
                          </span>
                        </p>
                      </div>
                    </div>

                    {activeQuote.tierDiscountPercentage > 0 && (
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {activeQuote.tierDiscountPercentage}% Member Discount
                      </span>
                    )}
                  </div>

                  {activeQuote.maxRedeemablePoints >= activeQuote.minRedeemPoints ? (
                    <div className="mt-4 rounded-2xl border border-primary/25 bg-primary/5 p-4 space-y-3">
                      <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <div className="flex items-center gap-2.5">
                          <Checkbox
                            checked={useLoyaltyPoints}
                            onCheckedChange={(checked) => {
                              const next = Boolean(checked);
                              setUseLoyaltyPoints(next);
                              if (next && pointsToRedeem < activeQuote.minRedeemPoints) {
                                setPointsToRedeem(activeQuote.maxRedeemablePoints);
                              }
                            }}
                          />
                          <div>
                            <span className="text-sm font-semibold text-foreground block">
                              Redeem loyalty points for instant discount
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Use {activeQuote.minRedeemPoints.toLocaleString()} to{" "}
                              {activeQuote.maxRedeemablePoints.toLocaleString()} pts (1 pt ={" "}
                              {formatCurrency(activeQuote.bdtPerPointRedeem)})
                            </span>
                          </div>
                        </div>
                      </label>

                      {useLoyaltyPoints && (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 border-t border-border/60">
                          <Input
                            type="number"
                            min={activeQuote.minRedeemPoints}
                            max={activeQuote.maxRedeemablePoints}
                            value={pointsToRedeem}
                            onChange={(e) => setPointsToRedeem(Number(e.target.value) || 0)}
                            className="h-9 sm:w-44"
                          />
                          <button
                            type="button"
                            onClick={() => setPointsToRedeem(activeQuote.maxRedeemablePoints)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer self-start sm:self-auto"
                          >
                            Use Max ({activeQuote.maxRedeemablePoints.toLocaleString()} pts)
                          </button>
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 sm:ml-auto">
                            Saves {formatCurrency(activeQuote.pointsDiscountAmount)}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Earn{" "}
                      <span className="font-semibold text-primary">
                        +{activeQuote.estimatedPointsToEarn.toLocaleString()} pts
                      </span>{" "}
                      upon completing this stay. Minimum {activeQuote.minRedeemPoints.toLocaleString()} pts required to redeem.
                    </p>
                  )}
                </section>
              )}

              {/* Payment Gateway: SSLCommerz */}
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <CreditCard className="size-4" />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold">Payment method</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Instant online checkout powered by SSLCommerz.
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-primary bg-primary/5 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CreditCard className="size-5 text-primary" />
                      <div>
                        <p className="text-sm font-semibold">
                          SSLCommerz Gateway (BDT)
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Debit/Credit Cards, bKash, Nagad, Rocket, Internet Banking
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Active
                    </span>
                  </div>
                </div>

                {/* 15-Minute Guaranteed Lock Callout */}
                <div className="mt-4 flex gap-3 rounded-2xl border border-primary/20 bg-secondary/40 p-4 text-xs leading-5">
                  <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <span className="font-semibold text-foreground">
                      15-Minute Blocked Status Guarantee:
                    </span>{" "}
                    When you click proceed, this room is immediately locked for
                    15 minutes to prevent any other guest from reserving it while you
                    complete your payment on the secure SSLCommerz portal.
                  </div>
                </div>
              </section>

              {/* Terms & Conditions */}
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
                <label className="flex cursor-pointer items-start gap-3">
                  <Controller
                    name="acceptTerms"
                    control={bookingControl}
                    render={({ field }) => (
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="mt-1"
                      />
                    )}
                  />
                  <span className="text-sm leading-6 text-muted-foreground">
                    I agree to the Velora Hotels reservation policy, terms of
                    stay, and 15-minute temporary reservation lock.
                  </span>
                </label>
              </section>
            </div>

            {/* Right Summary column */}
            <aside className="lg:sticky lg:top-24">
              <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <div className="relative aspect-[16/10]">
                  <Image
                    src={roomImage}
                    alt={room.name}
                    fill
                    className="object-cover"
                    sizes="380px"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 text-white">
                    <span className="rounded bg-black/40 px-2 py-0.5 text-xs uppercase font-semibold backdrop-blur">
                      {room.category}
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <h2 className="text-xl font-semibold">{room.name}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {room.bedCount} {room.bedType} Bed{room.bedCount > 1 ? "s" : ""} • Up to {room.capacity} guests
                  </p>

                  <div className="mt-5 space-y-3 border-y border-border py-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Check-in</span>
                      <span className="font-medium">{formatDate(checkInDate)}</span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Check-out</span>
                      <span className="font-medium">{formatDate(checkOutDate)}</span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Stay length</span>
                      <span className="font-medium">
                        {nights} {nights === 1 ? "night" : "nights"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Guests</span>
                      <span className="font-medium">
                        {guests} {guests === 1 ? "guest" : "guests"}
                      </span>
                    </div>
                  </div>

                  {/* Pricing breakdown */}
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">
                        {formatCurrency(pricePerNight)} × {nights} night{nights === 1 ? "" : "s"}
                      </span>
                      <span className="font-medium">{formatCurrency(roomSubtotal)}</span>
                    </div>

                    {activeQuote ? (
                      <>
                        {activeQuote.appliedDiscountSource === "LoyaltyTier" && activeQuote.appliedDiscountAmount > 0 ? (
                          <div className="flex justify-between gap-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="flex items-center gap-1">
                              <Crown className="size-3" />
                              {activeQuote.loyaltyTier} Member Rate ({activeQuote.appliedDiscountPercentage}%)
                            </span>
                            <span>- {formatCurrency(activeQuote.appliedDiscountAmount)}</span>
                          </div>
                        ) : appliedOffer && offerDiscountAmount > 0 ? (
                          <div className="flex justify-between gap-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="flex items-center gap-1">
                              <Sparkles className="size-3" />
                              {appliedOffer.title} ({appliedOffer.discount})
                            </span>
                            <span>- {formatCurrency(offerDiscountAmount)}</span>
                          </div>
                        ) : null}

                        {activeQuote.pointsRedeemed > 0 && (
                          <div className="flex justify-between gap-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="flex items-center gap-1">
                              <Award className="size-3" />
                              Points Redeemed ({activeQuote.pointsRedeemed.toLocaleString()} pts)
                            </span>
                            <span>- {formatCurrency(activeQuote.pointsDiscountAmount)}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      appliedOffer &&
                      offerDiscountAmount > 0 && (
                        <div className="flex justify-between gap-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <span className="flex items-center gap-1">
                            <Sparkles className="size-3" />
                            {appliedOffer.title} ({appliedOffer.discount})
                          </span>
                          <span>- {formatCurrency(offerDiscountAmount)}</span>
                        </div>
                      )
                    )}

                    <div className="flex justify-between gap-4 text-xs text-muted-foreground">
                      <span>Taxes &amp; fees</span>
                      <span>Included</span>
                    </div>

                    {activeQuote && activeQuote.estimatedPointsToEarn > 0 && (
                      <div className="flex justify-between gap-4 text-xs text-primary font-medium">
                        <span>Estimated points earned at check-out</span>
                        <span>+{activeQuote.estimatedPointsToEarn.toLocaleString()} pts</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-end justify-between border-t border-border pt-4">
                    <div>
                      <p className="text-sm font-medium text-foreground">Total (BDT)</p>
                      <p className="text-xs text-muted-foreground">
                        Whole number currency
                      </p>
                    </div>

                    <p className="text-2xl font-bold text-foreground">
                      {formatCurrency(total)}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || room?.status === "Maintenance" || room?.status === "Blocked"}
                    className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {room?.status === "Maintenance" || room?.status === "Blocked" ? (
                      "Room Currently Unavailable"
                    ) : submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Locking room & redirecting...
                      </>
                    ) : (
                      <>
                        Proceed to Payment
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </button>

                  <div className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                    <ShieldCheck className="size-4 text-emerald-500" />
                    <span>SSLCommerz Secured Payment Gateway</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-border bg-card p-4 text-xs leading-5 text-muted-foreground">
                <p className="font-medium text-foreground">Booking Policy</p>
                <p className="mt-1">
                  Upon clicking Proceed, your room is held for 15 minutes. Once payment
                  is confirmed by SSLCommerz, your booking is finalized and linked to your guest details.
                </p>
              </div>
            </aside>
          </div>
        </form>
      </div>
    </main>
  );
}
