"use client";

//_____________________________________________________________________________________//

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthContext";
import { useFavorites } from "@/providers/favorites-context";
import { apiFetch } from "@/lib/api";

//_____________________________________________________________________________________//

import { useEffect, useMemo, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  BadgeCheck,
  BedDouble,
  Bell,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Clock3,
  CreditCard,
  Crown,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  Heart,
  KeyRound,
  LockKeyhole,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  User,
  UserRound,
  UtensilsCrossed,
  Wrench,
  X,
} from "lucide-react";
import { format, parseISO, startOfDay } from "date-fns";
import { formatBdDateTime, formatDisplayDate, parseDateString } from "@/lib/date-utils";
import { DatePicker } from "@/components/ui/date-picker";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AppSelect } from "@/components/ui/app-select";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { UserReviewsModal } from "@/components/profile/user-reviews-modal";
import { submitGuestRoomRequest } from "@/lib/housekeeping-api";
import { getMyLoyaltySummary, type LoyaltyMemberSummary } from "@/lib/loyalty-api";
import "@/styles/profile.css";

import type {
  GuestBooking,
  GuestProfile,
  NotificationPreferences,
  ProfilePageProps,
} from "@/types/profile";
import {
  getPushPermissionState,
  sendTestPushNotification,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  type PushPermissionState,
} from "@/lib/push-notifications";
import {
  ChangeEmailModal,
  DeleteAccountModal,
  NotificationPreferenceSwitches,
} from "@/components/profile/ProfileAccountModals";
import { errorToast, infoToast, successToast } from "../ui/toast";

const EMPTY_VALUE = "Not provided";

function displayValue(value?: string) {
  return value?.trim() ? value : EMPTY_VALUE;
}

function getProfileCompletion(profile: GuestProfile) {
  const fields = [
    profile.name,
    profile.preferredName,
    profile.email,
    profile.phoneNumber,
    profile.nationalId,
    profile.passportNumber,
    profile.dateOfBirth,
    profile.address,
    profile.city,
    profile.country,
    profile.postalCode,
    profile.about,
    profile.profileImageUrl,
    profile.preferredRoomType,
    profile.preferredBedType,
  ];

  return Math.round(
    (fields.filter((value) => Boolean(value?.toString().trim())).length /
      fields.length) *
      100,
  );
}

function formatDate(value?: string) {
  if (!value) return EMPTY_VALUE;
  const formatted = formatDisplayDate(value, "MMM d, yyyy");
  if (formatted) return formatted;
  try {
    return format(parseISO(value), "MMM d, yyyy");
  } catch {
    return value;
  }
}

function formatDateTime(value?: string) {
  if (!value) return EMPTY_VALUE;
  const formatted = formatBdDateTime(value);
  return formatted === "—" ? value : formatted;
}

function bookingStatusClass(status: GuestBooking["status"]) {
  switch (status) {
    case "Confirmed":
      return "profile-status profile-status-success";
    case "Checked In":
      return "profile-status profile-status-info";
    case "Completed":
      return "profile-status profile-status-neutral";
    case "Cancelled":
      return "profile-status profile-status-danger";
    default:
      return "profile-status profile-status-warning";
  }
}

function classifyBookingDates(
  checkIn: string | undefined,
  checkOut: string | undefined,
  status: string,
  today: Date,
) {
  const ci = parseDateString(checkIn);
  const co = parseDateString(checkOut);
  const isInHouse =
    Boolean(ci && co && ci <= today && co >= today) &&
    (status === "Confirmed" || status === "Checked In");
  const isUpcoming =
    Boolean(ci && ci > today) &&
    status !== "Cancelled" &&
    status !== "Completed" &&
    status !== "NoShow";
  const isPast =
    Boolean(co && co < today) ||
    status === "Completed" ||
    status === "Cancelled" ||
    status === "NoShow";
  return { isInHouse, isUpcoming, isPast };
}

export default function ProfilePage({
  profile: initialProfile,
  onProfileSave,
  onPasswordChange,
  onPasswordReset,
  onTwoFactorToggle,
  onNotificationPreferencesChange,
  onAccountConnect,
  onAccountDisconnect,
  onProfileRefresh,
  onAccountDeleted,
}: ProfilePageProps) {
  //_____________________________________________________________________________________//

  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { favoriteIds } = useFavorites();
  const [profile, setProfile] = useState(initialProfile);
  const [syncedInitialProfile, setSyncedInitialProfile] = useState(initialProfile);
  if (initialProfile !== syncedInitialProfile) {
    setSyncedInitialProfile(initialProfile);
    setProfile(initialProfile);
  }
  const isEmailVerified = Boolean(
    profile.emailVerified || profile.connectedAccounts?.google,
  );
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [reviewsModalOpen, setReviewsModalOpen] = useState(false);
  const [loyaltySummary, setLoyaltySummary] = useState<LoyaltyMemberSummary | null>(null);

  useEffect(() => {
    let active = true;
    const t = window.setTimeout(() => {
      getMyLoyaltySummary()
        .then((res) => {
          if (active) setLoyaltySummary(res);
        })
        .catch(() => {});
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, []);
  const clientPushPermission = useSyncExternalStore<PushPermissionState>(
    () => () => {},
    () => getPushPermissionState(),
    () => "unsupported",
  );
  const [pushPermissionOverride, setPushPermissionOverride] =
    useState<PushPermissionState | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const pushPermission = pushPermissionOverride ?? clientPushPermission;

  async function handlePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      infoToast("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      infoToast("Profile images must be 5 MB or smaller.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    objectUrlRef.current = objectUrl;
    setPreviewAvatar(objectUrl);
    setUploadingPhoto(true);

    // Update profile in database in the background
    (async () => {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await apiFetch("/api/profile/picture", {
          method: "PUT",
          body: formData,
        });
        const data = await response.json();

        if (!response.ok) {
          setPreviewAvatar(null);
          URL.revokeObjectURL(objectUrl);
          if (objectUrlRef.current === objectUrl) objectUrlRef.current = null;
          errorToast(
            data.message ?? "Profile picture upload failed.",
            "Please try again",
          );
          return;
        }

        setProfile((prev) => ({
          ...prev,
          profileImageUrl: data.profilePictureUrl,
        }));
        setPreviewAvatar(null);
        URL.revokeObjectURL(objectUrl);
        if (objectUrlRef.current === objectUrl) objectUrlRef.current = null;
        await refreshUser();

        successToast(
          "Profile photo updated.",
          "You can change it whenever you want.",
        );
      } catch {
        setPreviewAvatar(null);
        URL.revokeObjectURL(objectUrl);
        if (objectUrlRef.current === objectUrl) objectUrlRef.current = null;
        errorToast(
          "The profile photo could not be updated.",
          "Please try again sometimes later",
        );
      } finally {
        setUploadingPhoto(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    })();
  }

  //_____________________________________________________________________________________//

  const [isEditing, setIsEditing] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const completion = useMemo(() => getProfileCompletion(profile), [profile]);
  const upcomingBookings = useMemo(
    () =>
      profile.bookings
        .filter(
          (booking) =>
            booking.status === "Confirmed" || booking.status === "Pending",
        )
        .slice(0, 3),
    [profile.bookings],
  );

  const { register, control, handleSubmit, reset, setValue, watch } = useForm({
    defaultValues: {
      name: profile.name,
      preferredName: profile.preferredName ?? "",
      phoneNumber: profile.phoneNumber ?? "",
      nationalId: profile.nationalId ?? "",
      passportNumber: profile.passportNumber ?? "",
      dateOfBirth: profile.dateOfBirth ?? "",
      address: profile.address ?? "",
      city: profile.city ?? "",
      country: profile.country ?? "",
      postalCode: profile.postalCode ?? "",
      about: profile.about ?? "",
      preferredRoomType: profile.preferredRoomType ?? "",
      preferredBedType: profile.preferredBedType ?? "",
      preferredFloor: profile.preferredFloor ?? "No preference",
      smokingPreference: profile.smokingPreference ?? "Non-smoking",
      accessibilityNeeds: profile.accessibilityNeeds ?? "",
    },
  });

  useEffect(() => {
    reset({
      name: initialProfile.name,
      preferredName: initialProfile.preferredName ?? "",
      phoneNumber: initialProfile.phoneNumber ?? "",
      nationalId: initialProfile.nationalId ?? "",
      passportNumber: initialProfile.passportNumber ?? "",
      dateOfBirth: initialProfile.dateOfBirth ?? "",
      address: initialProfile.address ?? "",
      city: initialProfile.city ?? "",
      country: initialProfile.country ?? "",
      postalCode: initialProfile.postalCode ?? "",
      about: initialProfile.about ?? "",
      preferredRoomType: initialProfile.preferredRoomType ?? "",
      preferredBedType: initialProfile.preferredBedType ?? "",
      preferredFloor: initialProfile.preferredFloor ?? "No preference",
      smokingPreference: initialProfile.smokingPreference ?? "Non-smoking",
      accessibilityNeeds: initialProfile.accessibilityNeeds ?? "",
    });
  }, [initialProfile, reset]);

  const watchedDob = watch("dateOfBirth");
  const parsedDob = useMemo(() => {
    if (!watchedDob) return undefined;
    const d = parseISO(watchedDob);
    return isNaN(d.getTime()) ? undefined : d;
  }, [watchedDob]);

  const [reservationTab, setReservationTab] = useState<
    "all" | "in-house" | "upcoming" | "past"
  >("all");
  const todayDate = useMemo(() => startOfDay(new Date()), []);

  const categorizedBookings = useMemo(() => {
    const all = profile.bookings || [];
    const inHouse = all.filter((b) => classifyBookingDates(b.checkIn, b.checkOut, b.status, todayDate).isInHouse);
    const upcoming = all.filter((b) => classifyBookingDates(b.checkIn, b.checkOut, b.status, todayDate).isUpcoming);
    const past = all.filter((b) => classifyBookingDates(b.checkIn, b.checkOut, b.status, todayDate).isPast);

    let displayList = all;
    if (reservationTab === "in-house") displayList = inHouse;
    else if (reservationTab === "upcoming") displayList = upcoming;
    else if (reservationTab === "past") displayList = past;

    return { all, inHouse, upcoming, past, displayList };
  }, [profile.bookings, todayDate, reservationTab]);

  // Spendings State & Actions
  interface UserSpendingOrder {
    id: string;
    orderNumber: string;
    destination: string;
    itemsSummary: string;
    totalAmount: number;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    orderCategory: string;
    orderTime: string;
    deliveredAt?: string;
  }

  interface UserSpendingsData {
    hasActiveStay: boolean;
    roomNumber: string;
    roomName: string;
    activeBookingId?: string;
    totalUnpaid: number;
    totalPaid: number;
    unpaidCount: number;
    unpaidOrders: UserSpendingOrder[];
    paidOrders: UserSpendingOrder[];
  }

  const [spendings, setSpendings] = useState<UserSpendingsData | null>(null);
  const [loadingSpendings, setLoadingSpendings] = useState(false);
  const [payingAllSpendings, setPayingAllSpendings] = useState(false);
  const [payingCategory, setPayingCategory] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [guestRequestModalOpen, setGuestRequestModalOpen] = useState(false);

  const loadSpendings = useCallback(async () => {
    try {
      setLoadingSpendings(true);
      const res = await apiFetch("/api/food/user-spendings");
      if (res.ok) {
        const data = await res.json();
        setSpendings(data);
      }
    } catch (err) {
      console.error("Failed to load user spendings:", err);
    } finally {
      setLoadingSpendings(false);
    }
  }, []);

  const unpaidCategories = useMemo(() => {
    if (!spendings?.unpaidOrders || spendings.unpaidOrders.length === 0) return [];
    const map = new Map<string, { category: string; totalAmount: number; count: number; orders: UserSpendingOrder[] }>();
    for (const order of spendings.unpaidOrders) {
      const cat = order.orderCategory?.trim() || "In-Room Dining";
      const existing = map.get(cat) || { category: cat, totalAmount: 0, count: 0, orders: [] };
      existing.totalAmount += order.totalAmount;
      existing.count += 1;
      existing.orders.push(order);
      map.set(cat, existing);
    }
    return Array.from(map.values());
  }, [spendings]);

  useEffect(() => {
    loadSpendings();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const paymentStatus = params.get("payment");
      if (paymentStatus === "spendings_success") {
        successToast("Room service & incidental spendings settled successfully via SSLCommerz!");
        window.history.replaceState({}, "", window.location.pathname);
      } else if (paymentStatus === "order_success") {
        successToast("In-room dining order paid successfully via SSLCommerz!");
        window.history.replaceState({}, "", window.location.pathname);
      } else if (paymentStatus === "cancelled") {
        infoToast("Online payment cancelled. You can settle these charges upon check-out at the Front Desk.");
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, [loadSpendings]);

  const handlePaySpendings = async (category?: string) => {
    try {
      if (category && category !== "ALL") {
        setPayingCategory(category);
      } else {
        setPayingAllSpendings(true);
      }
      infoToast("Connecting", "Initiating SSLCommerz payment portal...");
      const res = await apiFetch("/api/food/user-spendings/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: category || "ALL" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Could not initiate payment.");
      }
      if (data.gatewayPageUrl) {
        window.location.href = data.gatewayPageUrl;
      } else {
        throw new Error("No gateway page URL returned.");
      }
    } catch (err: unknown) {
      errorToast(err instanceof Error ? err.message : "Failed to initiate payment.");
    } finally {
      setPayingCategory(null);
      setPayingAllSpendings(false);
    }
  };

  const handlePayAllSpendings = async () => {
    await handlePaySpendings("ALL");
  };

  const handlePaySingleOrder = async (orderId: string) => {
    try {
      setPayingOrderId(orderId);
      const res = await apiFetch(`/api/food/orders/${orderId}/pay`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Could not initiate payment.");
      }
      if (data.gatewayPageUrl) {
        window.location.href = data.gatewayPageUrl;
      }
    } catch (err: unknown) {
      errorToast(err instanceof Error ? err.message : "Failed to initiate payment.");
    } finally {
      setPayingOrderId(null);
    }
  };

  function startEditing() {
    reset({
      name: profile.name,
      preferredName: profile.preferredName ?? "",
      phoneNumber: profile.phoneNumber ?? "",
      nationalId: profile.nationalId ?? "",
      passportNumber: profile.passportNumber ?? "",
      dateOfBirth: profile.dateOfBirth ?? "",
      address: profile.address ?? "",
      city: profile.city ?? "",
      country: profile.country ?? "",
      postalCode: profile.postalCode ?? "",
      about: profile.about ?? "",
      preferredRoomType: profile.preferredRoomType ?? "",
      preferredBedType: profile.preferredBedType ?? "",
      preferredFloor: profile.preferredFloor ?? "No preference",
      smokingPreference: profile.smokingPreference ?? "Non-smoking",
      accessibilityNeeds: profile.accessibilityNeeds ?? "",
    });
    setIsEditing(true);
  }

  async function saveProfile(values: Record<string, string>) {
    const updated: GuestProfile = {
      ...profile,
      name: values.name.trim(),
      preferredName: values.preferredName.trim() || undefined,
      phoneNumber: values.phoneNumber.trim() || undefined,
      nationalId: values.nationalId.trim() || undefined,
      passportNumber: values.passportNumber.trim() || undefined,
      dateOfBirth: values.dateOfBirth || undefined,
      address: values.address.trim() || undefined,
      city: values.city.trim() || undefined,
      country: values.country.trim() || undefined,
      postalCode: values.postalCode.trim() || undefined,
      about: values.about.trim() || undefined,
      preferredRoomType: values.preferredRoomType || undefined,
      preferredBedType: values.preferredBedType || undefined,
      preferredFloor: values.preferredFloor as GuestProfile["preferredFloor"],
      smokingPreference:
        values.smokingPreference as GuestProfile["smokingPreference"],
      accessibilityNeeds: values.accessibilityNeeds.trim() || undefined,
    };

    try {
      setSaving(true);
      await onProfileSave?.(updated);
      setProfile(updated);
      setIsEditing(false);
    } catch {
      // Handled by caller toast
    } finally {
      setSaving(false);
    }
  }

  async function toggleTwoFactor() {
    const nextValue = !profile.twoFactorEnabled;

    if (nextValue && !isEmailVerified) {
      infoToast("Email verification required", "Verify your email address first before enabling two-factor authentication.");
      setEmailModalOpen(true);
      return;
    }

    try {
      await onTwoFactorToggle?.(nextValue);
      setProfile((current) => ({ ...current, twoFactorEnabled: nextValue }));
    } catch {
      // Handled by caller toast
    }
  }

  async function updatePreferences(preferences: NotificationPreferences) {
    const normalized: NotificationPreferences = {
      ...preferences,
      securityAlerts: true,
    };
    const wasPushEnabled = profile.notificationPreferences.pushNotificationsEnabled;

    try {
      await onNotificationPreferencesChange?.(normalized);
      setProfile((current) => ({
        ...current,
        notificationPreferences: normalized,
      }));
      setPreferencesOpen(false);

      if (normalized.pushNotificationsEnabled && !wasPushEnabled) {
        setPushBusy(true);
        const result = await subscribeToWebPush();
        setPushPermissionOverride(result.permission);
        setPushBusy(false);
        if (result.subscribed) {
          successToast("Browser push alerts activated for this device.");
        } else if (result.error) {
          infoToast(result.error);
        }
      } else if (!normalized.pushNotificationsEnabled && wasPushEnabled) {
        setPushBusy(true);
        await unsubscribeFromWebPush();
        setPushPermissionOverride(getPushPermissionState());
        setPushBusy(false);
      }
    } catch {
      // Handled by caller toast
    }
  }

  async function handleEnableBrowserPush() {
    setPushBusy(true);
    const result = await subscribeToWebPush();
    setPushPermissionOverride(result.permission);
    setPushBusy(false);
    if (result.subscribed) {
      successToast("Browser push alerts activated.");
    } else if (result.error) {
      errorToast(result.error);
    }
  }

  async function handleSendTestPush() {
    setPushBusy(true);
    const sent = await sendTestPushNotification();
    setPushBusy(false);
    if (sent) {
      successToast("Test push sent! Check your browser alerts and notification bell.");
    } else {
      errorToast("Could not send test push. Make sure browser alerts are enabled first.");
    }
  }

  return (
    <main className="profile-page">
      <div className="profile-shell">
        <header className="profile-page-header">
          <div>
            <h1 className="profile-page-title">My Profile</h1>
            <p className="profile-page-subtitle">
              Manage your personal details, reservations, preferences, and
              account security.
            </p>
          </div>
          <div className="profile-header-actions">
            <Link
              href="/bookings"
              className="profile-button profile-button-secondary"
            >
              <CalendarDays size={18} />
              My bookings
            </Link>
            <button
              type="button"
              onClick={() => setPreferencesOpen(true)}
              className="profile-button profile-button-secondary"
            >
              <Settings size={18} />
              Preferences
            </button>
          </div>
        </header>

        
        <section className="profile-hero profile-card">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar relative overflow-hidden">
              {previewAvatar ||
              profile.profileImageUrl ||
              user?.profilePictureUrl ? (
                <Image
                  src={
                    previewAvatar ||
                    profile.profileImageUrl ||
                    user?.profilePictureUrl ||
                    ""
                  }
                  alt={`${profile.name}'s profile`}
                  width={300}
                  height={300}
                  unoptimized={Boolean(
                    previewAvatar ||
                    (
                      previewAvatar ||
                      profile.profileImageUrl ||
                      user?.profilePictureUrl
                    )?.startsWith("blob:"),
                  )}
                />
              ) : (
                <UserRound size={68} strokeWidth={1.6} />
              )}
              {uploadingPhoto && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-xs font-semibold">
                  Updating...
                </div>
              )}
            </div>

            <button
              type="button"
              className="profile-avatar-edit"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change profile photo"
              title="Change profile photo"
              disabled={uploadingPhoto}
            >
              <Camera size={17} />
            </button>
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handlePhoto}
            />
          </div>

          <div className="profile-hero-content">
            <div className="profile-identity">
              <div>
                <div className="profile-name-row">
                  <h2>{displayValue(profile.name)}</h2>
                  {isEmailVerified && (
                    <span className="profile-verified-badge">
                      <BadgeCheck size={17} />
                      Verified guest
                    </span>
                  )}
                </div>
                <p className="profile-email">
                  <Mail size={16} />
                  <span>{profile.email}</span>
                  {!isEmailVerified && (
                    <button
                      type="button"
                      onClick={() => setEmailModalOpen(true)}
                      className="ml-2 text-xs font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30 transition-all cursor-pointer inline-flex items-center gap-1"
                    >
                      Verify now
                    </button>
                  )}
                </p>
                <p className="profile-member-since">
                  Member since {formatDate(profile.memberSince)}
                </p>
              </div>

              <button
                type="button"
                onClick={startEditing}
                className="profile-button profile-button-primary"
              >
                <Edit3 size={18} />
                Edit profile
              </button>
            </div>

            <div className="profile-completion">
              <div className="profile-progress-heading">
                <span>Profile completion</span>
                <strong>{completion}%</strong>
              </div>
              <div
                className="profile-progress-track"
                aria-label={`Profile completion ${completion}%`}
              >
                <div
                  className="profile-progress-value"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <p>
                {completion < 80
                  ? "Complete your profile to make future reservations faster."
                  : "Your profile is ready for a smoother hotel experience."}
              </p>
            </div>
          </div>

          <div className="profile-stat-grid">
            <StatCard
              icon={<CalendarDays />}
              value={profile.bookings.length}
              label="Bookings"
            />
            <button
              type="button"
              onClick={() => setReviewsModalOpen(true)}
              className="text-left w-full focus:outline-hidden hover:opacity-90 transition cursor-pointer"
              title="Click to view and manage your reviews"
            >
              <StatCard
                icon={<Star />}
                value={profile.reviewCount}
                label="Reviews"
              />
            </button>
            <StatCard
              icon={<CreditCard />}
              value={profile.loyaltyPoints ?? 0}
              label="Loyalty points"
            />
          </div>
        </section>

        <div className="profile-content-grid">
          <div className="profile-main-column">
            <section
              className="profile-card profile-section"
              id="personal-information"
            >
              <SectionHeader
                icon={<User />}
                title="Personal information"
                description="The details used for reservations and guest communication."
                action={
                  <button
                    type="button"
                    onClick={startEditing}
                    className="profile-icon-button"
                    aria-label="Edit personal information"
                  >
                    <Edit3 size={18} />
                  </button>
                }
              />

              {isEditing ? (
                <form
                  onSubmit={handleSubmit(saveProfile)}
                  className="profile-form"
                >
                  <div className="profile-form-grid">
                    <Field
                      label="Full name"
                      icon={<UserRound size={16} />}
                      error={undefined}
                    >
                      <Input
                        {...register("name", { required: "Name is required" })}
                      />
                    </Field>
                    <Field
                      label="Preferred name"
                      icon={<UserRound size={16} />}
                    >
                      <Input
                        {...register("preferredName")}
                        placeholder="How you like to be addressed"
                      />
                    </Field>
                    <Field label="Email address" icon={<Mail size={16} />}>
                      <div className="profile-input-with-status">
                        <Input value={profile.email} readOnly />
                        {isEmailVerified ? (
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 shrink-0">
                            <BadgeCheck
                              size={14}
                              className="profile-success-icon"
                            />
                            Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEmailModalOpen(true)}
                            className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-full border border-amber-500/30 transition cursor-pointer shrink-0"
                          >
                            <ShieldAlert size={13} />
                            Verify email
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setChangeEmailOpen(true)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-full border border-primary/25 transition cursor-pointer shrink-0"
                        >
                          Change
                        </button>
                      </div>
                      <small>
                        {isEmailVerified
                          ? "Your email is verified for account security."
                          : "Email verification secures your bookings and hotel notifications."}
                      </small>
                    </Field>
                    <Field label="Phone number" icon={<Phone size={16} />}>
                      <div className="profile-input-with-status">
                        <Input
                          {...register("phoneNumber")}
                          type="tel"
                          autoComplete="tel"
                        />
                        {profile.phoneVerified ? (
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 shrink-0">
                            <BadgeCheck
                              size={14}
                              className="profile-success-icon"
                            />
                            Verified
                          </span>
                        ) : (
                          <span
                            className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-full shrink-0"
                            title="Phone verified manually by hotel reception"
                          >
                            Manual verification
                          </span>
                        )}
                      </div>
                      <small>
                        {profile.phoneVerified
                          ? "Your phone number is confirmed."
                          : "Phone verification is completed manually by hotel reception staff after a brief security call."}
                      </small>
                    </Field>
                    <Field label="National ID" icon={<CreditCard size={16} />}>
                      <Input
                        {...register("nationalId")}
                        autoComplete="off"
                        placeholder="National ID number"
                      />
                    </Field>
                    <Field label="Passport number" icon={<Globe2 size={16} />}>
                      <Input
                        {...register("passportNumber")}
                        autoComplete="off"
                        placeholder="Passport number"
                      />
                    </Field>
                    <Field
                      label="Date of birth"
                      icon={<CalendarDays size={16} />}
                    >
                      <DatePicker
                        date={parsedDob}
                        onDateChange={(selectedDate) => {
                          setValue(
                            "dateOfBirth",
                            selectedDate
                              ? format(selectedDate, "yyyy-MM-dd")
                              : "",
                            { shouldDirty: true },
                          );
                        }}
                        placeholder="Select date of birth"
                        captionLayout="dropdown"
                        startMonth={new Date(1940, 0)}
                        endMonth={new Date()}
                        disabled={(date) => date > new Date()}
                        buttonClassName="h-10 rounded-lg text-sm bg-background border-border w-full justify-start text-left font-normal"
                      />
                    </Field>
                    <Field label="Address" icon={<MapPin size={16} />}>
                      <Input
                        {...register("address")}
                        autoComplete="street-address"
                      />
                    </Field>
                    <Field label="City" icon={<MapPin size={16} />}>
                      <Input
                        {...register("city")}
                        autoComplete="address-level2"
                      />
                    </Field>
                    <Field label="Country" icon={<Globe2 size={16} />}>
                      <Input
                        {...register("country")}
                        autoComplete="country-name"
                      />
                    </Field>
                    <Field label="Postal code" icon={<MapPin size={16} />}>
                      <Input
                        {...register("postalCode")}
                        autoComplete="postal-code"
                      />
                    </Field>
                  </div>

                  <Field label="About me" icon={<MessageSquare size={16} />}>
                    <Textarea {...register("about")} rows={4} maxLength={500} />
                  </Field>

                  <div className="profile-form-divider" />
                  <div>
                    <h3 className="profile-subsection-title">
                      Stay preferences
                    </h3>
                    <p className="profile-help-text">
                      Save preferences that can be used when creating future
                      reservations. They do not replace a booking-specific
                      request.
                    </p>
                  </div>

                  <div className="profile-form-grid">
                    <Field label="Preferred room type">
                      <Controller
                        name="preferredRoomType"
                        control={control}
                        render={({ field }) => (
                          <AppSelect
                            value={field.value}
                            onValueChange={field.onChange}
                            className="min-h-[42px] rounded-[0.7rem] border-input bg-background text-[0.86rem]"
                            options={[
                              { value: "", label: "No preference" },
                              { value: "Standard", label: "Standard" },
                              { value: "Deluxe", label: "Deluxe" },
                              { value: "Suite", label: "Suite" },
                              { value: "Family", label: "Family" },
                            ]}
                          />
                        )}
                      />
                    </Field>
                    <Field label="Preferred bed type">
                      <Controller
                        name="preferredBedType"
                        control={control}
                        render={({ field }) => (
                          <AppSelect
                            value={field.value}
                            onValueChange={field.onChange}
                            className="min-h-[42px] rounded-[0.7rem] border-input bg-background text-[0.86rem]"
                            options={[
                              { value: "", label: "No preference" },
                              { value: "Single", label: "Single" },
                              { value: "Twin", label: "Twin" },
                              { value: "Double", label: "Double" },
                              { value: "King", label: "King" },
                              { value: "Queen", label: "Queen" },
                            ]}
                          />
                        )}
                      />
                    </Field>
                    <Field label="Preferred floor">
                      <Controller
                        name="preferredFloor"
                        control={control}
                        render={({ field }) => (
                          <AppSelect
                            value={field.value}
                            onValueChange={field.onChange}
                            className="min-h-[42px] rounded-[0.7rem] border-input bg-background text-[0.86rem]"
                            options={[
                              { value: "No preference", label: "No preference" },
                              { value: "Low", label: "Low" },
                              { value: "Middle", label: "Middle" },
                              { value: "High", label: "High" },
                            ]}
                          />
                        )}
                      />
                    </Field>
                    <Field label="Smoking preference">
                      <Controller
                        name="smokingPreference"
                        control={control}
                        render={({ field }) => (
                          <AppSelect
                            value={field.value}
                            onValueChange={field.onChange}
                            className="min-h-[42px] rounded-[0.7rem] border-input bg-background text-[0.86rem]"
                            options={[
                              { value: "Non-smoking", label: "Non-smoking" },
                              { value: "Smoking", label: "Smoking" },
                              { value: "No preference", label: "No preference" },
                            ]}
                          />
                        )}
                      />
                    </Field>
                  </div>

                  <Field
                    label="Accessibility needs"
                    icon={<ShieldCheck size={16} />}
                  >
                    <Textarea
                      {...register("accessibilityNeeds")}
                      rows={3}
                      maxLength={500}
                      placeholder="Optional information that may help the hotel prepare your stay."
                    />
                  </Field>

                  <div className="profile-form-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        reset();
                      }}
                      className="profile-button profile-button-secondary"
                    >
                      <X size={18} />
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="profile-button profile-button-primary"
                    >
                      <Save size={18} />
                      {saving ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="profile-info-grid">
                  <InfoItem
                    label="Full name"
                    value={profile.name}
                    icon={<UserRound />}
                  />
                  <InfoItem
                    label="Preferred name"
                    value={profile.preferredName}
                    icon={<UserRound />}
                  />
                  <InfoItem
                    label="Email address"
                    value={profile.email}
                    icon={<Mail />}
                    verified={isEmailVerified}
                    action={
                      <button
                        type="button"
                        onClick={() => setChangeEmailOpen(true)}
                        className="ml-2 text-xs font-semibold text-primary hover:underline bg-transparent border-0 cursor-pointer"
                      >
                        Change
                      </button>
                    }
                  />
                  <InfoItem
                    label="Phone number"
                    value={profile.phoneNumber}
                    icon={<Phone />}
                    verified={profile.phoneVerified}
                  />
                  <InfoItem
                    label="National ID"
                    value={profile.nationalId}
                    icon={<CreditCard />}
                    privateValue
                  />
                  <InfoItem
                    label="Passport number"
                    value={profile.passportNumber}
                    icon={<Globe2 />}
                    privateValue
                  />
                  <InfoItem
                    label="Date of birth"
                    value={formatDate(profile.dateOfBirth)}
                    icon={<CalendarDays />}
                  />
                  <InfoItem
                    label="Address"
                    value={profile.address}
                    icon={<MapPin />}
                  />
                  <InfoItem
                    label="Location"
                    value={[profile.city, profile.country]
                      .filter(Boolean)
                      .join(", ")}
                    icon={<Globe2 />}
                  />
                  <InfoItem
                    label="Postal code"
                    value={profile.postalCode}
                    icon={<MapPin />}
                  />
                  <div className="profile-info-item profile-info-item-wide">
                    <div className="profile-info-label">
                      <MessageSquare size={16} /> About me
                    </div>
                    <p>{displayValue(profile.about)}</p>
                  </div>

                  <div className="profile-form-divider profile-info-item-wide" />

                  <div className="profile-info-item profile-info-item-wide">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="profile-subsection-title">Stay preferences</h3>
                        <p className="profile-help-text">
                          Applied automatically to personalize room discovery and pre-fill reservation requests.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={startEditing}
                        className="profile-inline-action cursor-pointer"
                      >
                        <Edit3 size={14} /> Edit preferences
                      </button>
                    </div>
                    <div className="profile-info-grid">
                      <InfoItem
                        label="Preferred room type"
                        value={profile.preferredRoomType || "No preference"}
                        icon={<BedDouble size={16} />}
                      />
                      <InfoItem
                        label="Preferred bed type"
                        value={profile.preferredBedType || "No preference"}
                        icon={<Sparkles size={16} />}
                      />
                      <InfoItem
                        label="Preferred floor"
                        value={profile.preferredFloor || "No preference"}
                        icon={<MapPin size={16} />}
                      />
                      <InfoItem
                        label="Smoking preference"
                        value={profile.smokingPreference || "Non-smoking"}
                        icon={<ShieldCheck size={16} />}
                      />
                      {profile.accessibilityNeeds && (
                        <div className="profile-info-item profile-info-item-wide">
                          <div className="profile-info-label">
                            <ShieldCheck size={16} /> Accessibility & special notes
                          </div>
                          <p>{profile.accessibilityNeeds}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="profile-card profile-section">
              <SectionHeader
                icon={<ShieldCheck />}
                title="Login & security"
                description="Protect your account and control how you sign in."
              />

              <div className="profile-security-grid">
                <SecurityItem
                  icon={<Mail />}
                  title="Email verification"
                  description={
                    isEmailVerified
                      ? "Your email is verified."
                      : "Your email still needs verification."
                  }
                  status={isEmailVerified ? "Verified" : "Pending"}
                  positive={isEmailVerified}
                  action={
                    !isEmailVerified ? (
                      <button
                        type="button"
                        className="profile-link-button font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400"
                        onClick={() => setEmailModalOpen(true)}
                      >
                        Verify now
                      </button>
                    ) : undefined
                  }
                />
                <SecurityItem
                  icon={<Phone />}
                  title="Phone verification"
                  description={
                    profile.phoneVerified
                      ? "Your phone is verified."
                      : "Add and verify a phone number for account recovery."
                  }
                  status={profile.phoneVerified ? "Verified" : "Pending"}
                  positive={profile.phoneVerified}
                />
                <div className="profile-security-item">
                  <div className="profile-security-icon profile-security-icon-blue">
                    <KeyRound />
                  </div>
                  <div className="profile-security-body">
                    <div className="profile-security-title-row">
                      <h3>Password</h3>
                    </div>
                    <p>
                      {profile.hasPassword
                        ? `Last changed: ${formatDate(profile.lastPasswordChange)}`
                        : "No password set (signed in with social account)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="profile-link-button"
                    onClick={() => setPasswordOpen(true)}
                  >
                    {profile.hasPassword ? "Change" : "Set password"}
                  </button>
                </div>
                <div className="profile-security-item">
                  <div className="profile-security-icon profile-security-icon-purple">
                    <LockKeyhole />
                  </div>
                  <div className="profile-security-body">
                    <div className="profile-security-title-row">
                      <h3>Two-factor authentication</h3>
                      <span
                        className={
                          profile.twoFactorEnabled
                            ? "profile-mini-badge success"
                            : "profile-mini-badge warning"
                        }
                      >
                        {profile.twoFactorEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <p>
                      {profile.twoFactorEnabled
                        ? "Extra protection is active."
                        : isEmailVerified
                        ? "Add an additional verification step when signing in."
                        : "Verify your email address first to enable two-factor authentication."}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="profile-link-button"
                    onClick={toggleTwoFactor}
                  >
                    {profile.twoFactorEnabled
                      ? "Disable"
                      : isEmailVerified
                      ? "Enable"
                      : "Verify email"}
                  </button>
                </div>
              </div>

              <div className="profile-login-meta">
                <Clock3 size={17} />
                <span>Last login: {formatDateTime(profile.lastLoginAt)}</span>
              </div>
            </section>

            <section className="profile-card profile-section">
              <SectionHeader
                icon={<CalendarDays />}
                title="My Reservations"
                description="View your active in-house stay, upcoming trips, and past reservations."
                action={
                  <Link href="/bookings" className="profile-link-button">
                    All bookings
                    <ChevronRight size={16} />
                  </Link>
                }
              />

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-b border-border pb-3">
                <button
                  type="button"
                  onClick={() => setReservationTab("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    reservationTab === "all"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All ({categorizedBookings.all.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReservationTab("in-house")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    reservationTab === "in-house"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                  Active / In-House ({categorizedBookings.inHouse.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReservationTab("upcoming")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    reservationTab === "upcoming"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Upcoming ({categorizedBookings.upcoming.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReservationTab("past")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    reservationTab === "past"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Past ({categorizedBookings.past.length})
                </button>
              </div>

              {categorizedBookings.displayList.length > 0 ? (
                <div className="profile-booking-list mt-3">
                  {categorizedBookings.displayList.map((booking) => {
                    const { isInHouse, isUpcoming } = classifyBookingDates(
                      booking.checkIn,
                      booking.checkOut,
                      booking.status,
                      todayDate,
                    );

                    return (
                      <div key={booking.id} className="profile-booking-row">
                        <div
                          className={`profile-booking-icon ${isInHouse ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : ""}`}
                        >
                          <CalendarDays />
                        </div>
                        <div className="profile-booking-main">
                          <div className="profile-booking-title-row">
                            <h3>{booking.hotelName}</h3>
                            <div className="flex items-center gap-2">
                              {isInHouse && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Currently In Hotel
                                </span>
                              )}
                              {isUpcoming && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                                  Upcoming Stay
                                </span>
                              )}
                              <span
                                className={bookingStatusClass(booking.status)}
                              >
                                {booking.status}
                              </span>
                            </div>
                          </div>
                          <p>
                            {booking.roomName} · #{booking.id}
                          </p>
                          <p className="profile-booking-dates">
                            {formatDate(booking.checkIn)} —{" "}
                            {formatDate(booking.checkOut)}
                          </p>
                        </div>
                        <div className="profile-booking-amount">
                          <strong>
                            {booking.currency} {booking.amount.toLocaleString()}
                          </strong>
                          <a href={`/bookings/${booking.id}`}>
                            Details <ExternalLink size={14} />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={<CalendarDays />}
                  title={
                    reservationTab === "in-house"
                      ? "No active in-house stay"
                      : reservationTab === "upcoming"
                        ? "No upcoming reservations"
                        : reservationTab === "past"
                          ? "No past reservations"
                          : "No reservations yet"
                  }
                  description={
                    reservationTab === "in-house"
                      ? "You do not currently have an active check-in at Hotel Velora."
                      : "Book your next luxury stay with us to enjoy exclusive guest privileges."
                  }
                  href="/rooms"
                  action="Browse rooms"
                />
              )}
            </section>

            {/* PAYABLE SPENDINGS & INCIDENTAL FOLIO SECTION (ONLY UNPAID) */}
            <section className="profile-card profile-section mt-6">
              <SectionHeader
                icon={<UtensilsCrossed />}
                title="Payable Spendings & In-Room Services"
                description="Review outstanding dining charges and room folio spendings. Settle in full or by category via SSLCommerz, or pay upon check-out at the Front Desk."
              />

              {/* IN-ROOM ASSISTANCE & CLEANING REQUEST (ACTIVE GUEST) */}
              {spendings?.hasActiveStay && (
                <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shrink-0 shadow-xs">
                      <Sparkles className="size-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">
                        In-House Stay: Room #{spendings.roomNumber} ({spendings.roomName})
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Need room cleaning (Make Up Room), fresh towels, extra amenities, or quick maintenance assistance?
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGuestRequestModalOpen(true)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground hover:opacity-90 transition shrink-0 shadow-xs cursor-pointer"
                  >
                    <Sparkles className="size-3.5" />
                    Request Room Service / Cleaning
                  </button>
                </div>
              )}

              {/* Spendings Overview Card - ONLY UNPAID */}
              <div className="mt-4 rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Total Unpaid Balance / Pay at Checkout
                    </span>
                    <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                  </div>
                  <div className="text-3xl font-black text-foreground">
                    ৳{spendings?.totalUnpaid.toLocaleString() ?? "0"}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {spendings?.unpaidOrders.length ?? 0} active unpaid charge(s) currently on your stay folio
                  </p>
                </div>

                {spendings && spendings.totalUnpaid > 0 && (
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border">
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Check className="size-4 text-emerald-600 shrink-0" />
                      <span>
                        Full settlement: Settle all room charges in one transaction via SSLCommerz.
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handlePayAllSpendings}
                      disabled={payingAllSpendings || Boolean(payingCategory)}
                      className="profile-button profile-button-primary inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    >
                      <CreditCard size={15} />
                      {payingAllSpendings ? "Connecting..." : `Pay All Unpaid (৳${spendings.totalUnpaid.toLocaleString()}) via SSLCommerz`}
                    </button>
                  </div>
                )}
              </div>

              {/* Partial Category-Level Payment Section */}
              {unpaidCategories.length > 0 && (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Pay by Category (Partial Settlement)
                    </h4>
                    <span className="text-[11px] text-muted-foreground">
                      {unpaidCategories.length} category with unpaid charges
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {unpaidCategories.map((catGroup) => (
                      <div
                        key={catGroup.category}
                        className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                              Spending Category
                            </span>
                            <h5 className="text-sm font-bold text-foreground mt-0.5">
                              {catGroup.category}
                            </h5>
                            <p className="text-[11px] text-muted-foreground">
                              {catGroup.count} unpaid order(s)
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-black text-foreground">
                              ৳{catGroup.totalAmount.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handlePaySpendings(catGroup.category)}
                          disabled={payingAllSpendings || payingCategory === catGroup.category}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 transition cursor-pointer disabled:opacity-50"
                        >
                          <CreditCard size={14} />
                          {payingCategory === catGroup.category
                            ? "Connecting..."
                            : `Pay Full ${catGroup.category} (৳${catGroup.totalAmount.toLocaleString()})`}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Unpaid Orders List */}
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Unpaid Folio Item Details ({spendings?.unpaidOrders.length ?? 0})
                  </h4>
                </div>

                {loadingSpendings ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    Loading unpaid folio spendings...
                  </div>
                ) : !spendings?.unpaidOrders || spendings.unpaidOrders.length === 0 ? (
                  <div className="py-8 text-center rounded-2xl border border-dashed border-border p-6 text-xs text-muted-foreground space-y-2">
                    <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                      <Check className="size-5" />
                    </div>
                    <p className="font-semibold text-foreground text-sm">All Room Spendings Settled</p>
                    <p className="text-muted-foreground">
                      You currently have zero outstanding food orders or unpaid charges on your room folio.
                    </p>
                  </div>
                ) : (
                  spendings.unpaidOrders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-border bg-card p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-foreground">
                            {order.orderNumber}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                            {order.orderCategory || "In-Room Dining"}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                              order.status === "Delivered"
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                : order.status === "InPreparation"
                                ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                                : "bg-sky-500/10 text-sky-600 border-sky-500/20"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-foreground">
                          {order.itemsSummary}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Destination: <strong>{order.destination}</strong> · Placed:{" "}
                          {new Date(order.orderTime).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div className="text-right">
                          <span className="text-sm font-black text-foreground">
                            ৳{order.totalAmount.toLocaleString()}
                          </span>
                          <span className="block text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            Unpaid / Pay at Checkout
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handlePaySingleOrder(order.id)}
                          disabled={payingOrderId === order.id}
                          className="px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <CreditCard size={13} />
                          {payingOrderId === order.id ? "Loading..." : "Pay Single Order"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="profile-sidebar">
            <section className="profile-card profile-section ">
              <SectionHeader
                icon={<Star />}
                title="VIP &amp; Loyalty Rewards"
                description="Your Hotel Velora membership tier &amp; points."
              />
              <div className="profile-loyalty">
                <div className="profile-loyalty-tier">
                  <div>
                    <span>Membership Tier</span>
                    {(loyaltySummary?.membershipNumber || profile.membershipNumber) && (
                      <div className="text-[10px] font-mono opacity-85 mt-0.5">
                        {loyaltySummary?.membershipNumber || profile.membershipNumber}
                      </div>
                    )}
                  </div>
                  <strong className="flex items-center gap-1.5">
                    {(loyaltySummary?.isVip || profile.isVip) && (
                      <Crown className="w-4 h-4 text-amber-300" />
                    )}
                    {loyaltySummary?.loyaltyTier || profile.loyaltyTier || "Guest"}
                  </strong>
                </div>
                <div className="profile-loyalty-points">
                  <div>
                    <strong>{(loyaltySummary?.loyaltyPoints ?? profile.loyaltyPoints ?? 0).toLocaleString()}</strong>
                    <span className="ml-1.5">spendable pts</span>
                  </div>
                  <span className="text-[11px] opacity-90">
                    {(loyaltySummary?.lifetimePoints ?? profile.lifetimePoints ?? 0).toLocaleString()} lifetime pts
                  </span>
                </div>

                {loyaltySummary && (
                  <div className="mt-3 pt-3 border-t border-white/20 space-y-1.5 text-[11px]">
                    {loyaltySummary.nextTier ? (
                      <>
                        <div className="flex items-center justify-between opacity-95">
                          <span>Progress to {loyaltySummary.nextTier}</span>
                          <span>{loyaltySummary.progressPercentage}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-300 transition-all"
                            style={{ width: `${loyaltySummary.progressPercentage}%` }}
                          />
                        </div>
                        <p className="opacity-85">
                          {loyaltySummary.pointsToNextTier > 0
                            ? `${loyaltySummary.pointsToNextTier.toLocaleString()} more lifetime pts`
                            : "Points met"}{" "}
                          or {loyaltySummary.staysToNextTier} more completed stay{loyaltySummary.staysToNextTier === 1 ? "" : "s"}
                        </p>
                      </>
                    ) : (
                      <p className="opacity-95 font-medium">
                        {loyaltySummary.isVipOverride
                          ? "Protected Executive VIP Status"
                          : "Top Automatic Loyalty Tier Unlocked"}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {loyaltySummary && loyaltySummary.discountPercentage > 0 && (
                <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-between">
                  <span>Active Member Stay Discount</span>
                  <span>{loyaltySummary.discountPercentage}% OFF ({loyaltySummary.earnMultiplier}x Earn)</span>
                </div>
              )}

              <div className="profile-benefit-list">
                {(loyaltySummary?.activePerks && loyaltySummary.activePerks.length > 0
                  ? loyaltySummary.activePerks
                  : [
                      "Faster booking with saved preferences",
                      "Centralized reservation history",
                      "Personalized guest communication",
                    ]
                ).map((perk) => (
                  <BenefitRow key={perk} text={perk} />
                ))}
              </div>

              {loyaltySummary?.recentTransactions && loyaltySummary.recentTransactions.length > 0 && (
                <div className="mt-4 pt-3 border-t border-border space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Recent Points Activity
                  </span>
                  <div className="space-y-1.5">
                    {loyaltySummary.recentTransactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-muted/40 border border-border/60"
                      >
                        <span className="truncate text-foreground">{tx.description}</span>
                        <span
                          className={`font-bold shrink-0 ${
                            tx.pointsDelta >= 0 ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="profile-card profile-section">
              <SectionHeader
                icon={<Heart className="text-rose-500 fill-rose-500/20" />}
                title="Loved & favorite rooms"
                description="Rooms saved to your account preferences."
              />
              <div className="mt-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  {favoriteIds.length === 1
                    ? "You have 1 room saved in your stay preferences."
                    : favoriteIds.length > 1
                      ? `You have ${favoriteIds.length} rooms saved in your stay preferences.`
                      : "No favorite rooms saved yet. Click the heart icon on any room to add it to your preferences."}
                </p>
                <Link
                  href="/rooms"
                  className="profile-button profile-button-secondary inline-flex items-center gap-2 text-xs font-semibold"
                >
                  <ExternalLink size={14} />
                  Explore & view rooms
                </Link>
              </div>
            </section>

            <section className="profile-card profile-section">
              <SectionHeader
                icon={<Bell />}
                title="Notifications"
                description="Control email & push channels and categories."
              />
              <NotificationPreferenceSwitches
                preferences={profile.notificationPreferences}
                onChange={(nextPrefs) => {
                  void updatePreferences(nextPrefs);
                }}
                pushPermission={pushPermission}
                pushBusy={pushBusy}
                onEnableBrowserPush={handleEnableBrowserPush}
                onSendTestPush={handleSendTestPush}
                compact
              />
            </section>

            <section className="profile-card profile-section">
              <SectionHeader
                icon={<Settings />}
                title="Quick actions"
                description="Common guest account tasks."
              />
              <QuickAction
                href="/bookings"
                icon={<CalendarDays />}
                title="My bookings"
                description="View and manage reservations"
              />
              <QuickAction
                icon={<Star />}
                title="My reviews"
                description="Review your hotel experiences"
                onClick={() => setReviewsModalOpen(true)}
              />
              <QuickAction
                href="/contact"
                icon={<MessageSquare />}
                title="Help & support"
                description="Get assistance from the hotel"
              />
            </section>

            <section className="profile-card profile-section">
              <SectionHeader
                icon={<Globe2 />}
                title="Connected accounts"
                description="External sign-in connections."
              />
              <ConnectedAccount
                name="Google"
                provider="google"
                connected={Boolean(profile.connectedAccounts?.google)}
                onConnect={onAccountConnect}
                onDisconnect={onAccountDisconnect}
              />
              <ConnectedAccount
                name="Facebook"
                provider="facebook"
                connected={Boolean(profile.connectedAccounts?.facebook)}
                onConnect={onAccountConnect}
                onDisconnect={onAccountDisconnect}
              />
              <ConnectedAccount
                name="GitHub"
                provider="github"
                connected={Boolean(
                  profile.connectedAccounts?.github ??
                  (profile.connectedAccounts as Record<string, unknown>)
                    ?.gitHub,
                )}
                onConnect={onAccountConnect}
                onDisconnect={onAccountDisconnect}
              />
              <ConnectedAccount
                name="LinkedIn"
                provider="linkedin"
                connected={Boolean(
                  profile.connectedAccounts?.linkedin ??
                  (profile.connectedAccounts as Record<string, unknown>)
                    ?.linkedIn,
                )}
                onConnect={onAccountConnect}
                onDisconnect={onAccountDisconnect}
              />
            </section>

            <section className="profile-card profile-section profile-danger-card">
              <SectionHeader
                icon={<AlertTriangle />}
                title="Danger zone"
                description="These actions may affect access to your account."
              />
              <button
                type="button"
                className="profile-danger-button"
                onClick={() => setResetOpen(true)}
              >
                <KeyRound size={17} />
                Reset password
              </button>
              <button
                type="button"
                onClick={() => setDeleteAccountOpen(true)}
                className="profile-danger-button"
              >
                <Trash2 size={17} />
                Request account deletion
              </button>
              <p className="profile-help-text">
                Account deletion requires verification and permanently removes
                your personal account and access.
              </p>
            </section>
          </aside>
        </div>
      </div>

      <PasswordModal
        open={passwordOpen}
        hasPassword={profile.hasPassword ?? true}
        onClose={() => setPasswordOpen(false)}
        onSubmit={async (currentPassword, newPassword) => {
          await onPasswordChange?.(currentPassword, newPassword);
          setPasswordOpen(false);
          setProfile((current) => ({
            ...current,
            hasPassword: true,
            lastPasswordChange: new Date().toISOString(),
          }));
        }}
      />

      <ResetPasswordModal
        open={resetOpen}
        email={profile.email}
        onClose={() => setResetOpen(false)}
        onPasswordResetSuccess={() => {
          setProfile((current) => ({
            ...current,
            hasPassword: true,
            lastPasswordChange: new Date().toISOString(),
          }));
        }}
      />

      <EmailVerificationModal
        open={emailModalOpen}
        email={profile.email}
        onClose={() => setEmailModalOpen(false)}
        onVerified={() => {
          setProfile((current) => ({
            ...current,
            emailVerified: true,
          }));
          onProfileRefresh?.();
        }}
      />

      {changeEmailOpen && (
        <ChangeEmailModal
          currentEmail={profile.email}
          hasPassword={profile.hasPassword ?? true}
          onClose={() => setChangeEmailOpen(false)}
          onEmailChanged={async (newEmail) => {
            setProfile((current) => ({
              ...current,
              email: newEmail,
              emailVerified: true,
            }));
            await refreshUser();
            await onProfileRefresh?.();
          }}
        />
      )}

      {deleteAccountOpen && (
        <DeleteAccountModal
          email={profile.email}
          hasPassword={profile.hasPassword ?? true}
          onClose={() => setDeleteAccountOpen(false)}
          onDeleted={async () => {
            if (onAccountDeleted) {
              await onAccountDeleted();
            } else {
              await refreshUser();
              router.push("/");
            }
          }}
        />
      )}

      <UserReviewsModal
        isOpen={reviewsModalOpen}
        onClose={() => setReviewsModalOpen(false)}
        onReviewsUpdated={onProfileRefresh}
      />

      {preferencesOpen && (
        <PreferencesModal
          open={preferencesOpen}
          preferences={profile.notificationPreferences}
          pushPermission={pushPermission}
          pushBusy={pushBusy}
          onEnableBrowserPush={handleEnableBrowserPush}
          onSendTestPush={handleSendTestPush}
          onClose={() => setPreferencesOpen(false)}
          onSave={updatePreferences}
        />
      )}

      {guestRequestModalOpen && spendings && (
        <GuestRoomRequestModal
          roomNumber={spendings.roomNumber}
          roomName={spendings.roomName}
          onClose={() => setGuestRequestModalOpen(false)}
          onSuccess={() => setGuestRequestModalOpen(false)}
        />
      )}
    </main>
  );
}

function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="profile-stat">
      <div className="profile-stat-icon">{icon}</div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="profile-section-header">
      <div className="profile-section-heading">
        <div className="profile-section-icon">{icon}</div>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

function Field({
  label,
  icon,
  children,
  error,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <label className="profile-field">
      <span className="profile-field-label">
        {icon}
        {label}
      </span>
      {children}
      {error && <small className="profile-field-error">{error}</small>}
    </label>
  );
}

function InfoItem({
  label,
  value,
  icon,
  verified,
  privateValue,
  action,
}: {
  label: string;
  value?: string;
  icon: React.ReactNode;
  verified?: boolean;
  privateValue?: boolean;
  action?: React.ReactNode;
}) {
  const shown =
    privateValue && value
      ? `${value.slice(0, 2)}••••${value.slice(-2)}`
      : displayValue(value);

  return (
    <div className="profile-info-item">
      <div className="profile-info-label">
        {icon}
        {label}
      </div>
      <div
        className={value ? "profile-info-value" : "profile-info-value muted"}
      >
        <span>{shown}</span>
        {verified && (
          <BadgeCheck
            size={16}
            className="profile-success-icon inline-block ml-1"
          />
        )}
        {action}
      </div>
    </div>
  );
}

function SecurityItem({
  icon,
  title,
  description,
  status,
  positive,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  status: string;
  positive: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="profile-security-item">
      <div
        className={`profile-security-icon ${positive ? "profile-security-icon-green" : "profile-security-icon-yellow"}`}
      >
        {icon}
      </div>
      <div className="profile-security-body">
        <div className="profile-security-title-row">
          <h3>{title}</h3>
          <span
            className={`profile-mini-badge ${positive ? "success" : "warning"}`}
          >
            {status}
          </span>
        </div>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function BookingRow({
  booking,
  compact = false,
}: {
  booking: GuestBooking;
  compact?: boolean;
}) {
  return (
    <div className={`profile-booking-row ${compact ? "compact" : ""}`}>
      <div className="profile-booking-icon">
        <CalendarDays />
      </div>
      <div className="profile-booking-main">
        <div className="profile-booking-title-row">
          <h3>{booking.hotelName}</h3>
          <span className={bookingStatusClass(booking.status)}>
            {booking.status}
          </span>
        </div>
        <p>
          {booking.roomName} · #{booking.id}
        </p>
        <p className="profile-booking-dates">
          {formatDate(booking.checkIn)} — {formatDate(booking.checkOut)}
        </p>
      </div>
      <div className="profile-booking-amount">
        <strong>
          {booking.currency} {booking.amount.toLocaleString()}
        </strong>
        {!compact && (
          <a href={`/bookings/${booking.id}`}>
            Details <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}

function BenefitRow({ text }: { text: string }) {
  return (
    <div className="profile-benefit-row">
      <Check size={15} />
      <span>{text}</span>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  title,
  description,
  onClick,
}: {
  href?: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick?: () => void;
}) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="profile-quick-action w-full text-left cursor-pointer border-0 bg-transparent"
      >
        <div className="profile-quick-icon">{icon}</div>
        <div>
          <strong>{title}</strong>
          <span>{description}</span>
        </div>
        <ChevronRight size={17} />
      </button>
    );
  }

  return (
    <a href={href || "#"} className="profile-quick-action">
      <div className="profile-quick-icon">{icon}</div>
      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <ChevronRight size={17} />
    </a>
  );
}

function ConnectedAccount({
  name,
  provider,
  connected,
  onConnect,
  onDisconnect,
}: {
  name: string;
  provider: string;
  connected: boolean;
  onConnect?: (provider: string) => void;
  onDisconnect?: (provider: string) => Promise<void> | void;
}) {
  const [loading, setLoading] = useState(false);
  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);

  async function confirmDisconnect() {
    try {
      setLoading(true);
      await onDisconnect?.(provider);
      setConfirmDisconnectOpen(false);
    } finally {
      setLoading(false);
    }
  }

  function handleAction() {
    if (connected) {
      setConfirmDisconnectOpen(true);
    } else {
      onConnect?.(provider);
    }
  }

  return (
    <div className="profile-connected-account">
      <div className="profile-connected-logo">{name.slice(0, 1)}</div>
      <div>
        <strong>{name}</strong>
        <span>{connected ? "Connected" : "Not connected"}</span>
      </div>
      <button
        type="button"
        onClick={handleAction}
        disabled={loading}
        className={
          connected
            ? "profile-connected-status active hover:opacity-80 cursor-pointer bg-transparent border-0"
            : "profile-connected-status hover:opacity-80 cursor-pointer bg-transparent border-0"
        }
      >
        {loading ? "..." : connected ? "Disconnect" : "Connect"}
      </button>
      <ConfirmModal
        isOpen={confirmDisconnectOpen}
        onClose={() => setConfirmDisconnectOpen(false)}
        onConfirm={confirmDisconnect}
        isLoading={loading}
        title={`Disconnect ${name}`}
        description={`Are you sure you want to disconnect ${name} from your Velora account?`}
        confirmText="Disconnect"
      />
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
  href,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="profile-empty-state">
      <div className="profile-empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {href && action && (
        <a href={href} className="profile-button profile-button-primary">
          {action}
        </a>
      )}
    </div>
  );
}

function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="profile-modal max-w-md sm:max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl gap-4"
      >
        <div className="profile-modal-header">
          <DialogTitle>{title}</DialogTitle>
          <button
            type="button"
            className="profile-icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function PasswordModal({
  open,
  hasPassword = true,
  onClose,
  onSubmit,
}: {
  open: boolean;
  hasPassword?: boolean;
  onClose: () => void;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>();

  return (
    <Modal
      open={open}
      title={hasPassword ? "Change password" : "Create password"}
      onClose={onClose}
    >
      <form
        className="profile-modal-form"
        onSubmit={handleSubmit(async (values) => {
          try {
            await onSubmit(
              hasPassword ? values.currentPassword : "",
              values.newPassword,
            );
            reset();
            onClose();
          } catch {
            // Caller already reports failure via errorToast
          }
        })}
      >
        {!hasPassword && (
          <p className="text-sm text-muted-foreground">
            You signed in with a social account and do not have a password yet.
            Create a password below to enable direct email sign-in.
          </p>
        )}

        {hasPassword && (
          <>
            <Field label="Current password">
              <div className="relative flex items-center">
                <Input
                  {...register("currentPassword", {
                    required: hasPassword
                      ? "Current password is required"
                      : false,
                  })}
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-0 top-0 bottom-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-0"
                  aria-label={showCurrent ? "Hide password" : "Show password"}
                >
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            {errors.currentPassword && (
              <small className="profile-field-error">
                {errors.currentPassword.message}
              </small>
            )}
          </>
        )}

        <Field label="New password">
          <div className="relative flex items-center">
            <Input
              {...register("newPassword", {
                required: "New password is required",
                minLength: { value: 6, message: "Use at least 6 characters." },
              })}
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-0 top-0 bottom-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-0"
              aria-label={showNew ? "Hide password" : "Show password"}
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        {errors.newPassword && (
          <small className="profile-field-error">
            {errors.newPassword.message}
          </small>
        )}

        <Field label="Confirm new password">
          <div className="relative flex items-center">
            <Input
              {...register("confirmPassword", {
                required: "Please confirm the new password.",
                validate: (value, formValues) =>
                  value === formValues.newPassword || "Passwords do not match.",
              })}
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-0 top-0 bottom-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-0"
              aria-label={showConfirm ? "Hide password" : "Show password"}
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        {errors.confirmPassword && (
          <small className="profile-field-error">
            {errors.confirmPassword.message}
          </small>
        )}

        <div className="profile-modal-actions">
          <button
            type="button"
            onClick={onClose}
            className="profile-button profile-button-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="profile-button profile-button-primary"
          >
            <Save size={17} />{" "}
            {hasPassword ? "Update password" : "Create password"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EmailVerificationModal({
  open,
  email,
  onClose,
  onVerified,
}: {
  open: boolean;
  email: string;
  onClose: () => void;
  onVerified: () => void;
}) {
  const [step, setStep] = useState<"send" | "confirm">("send");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const verifyForm = useForm({
    defaultValues: {
      code: "",
    },
  });
  const watchedCode = useWatch({ control: verifyForm.control, name: "code" }) ?? "";

  useEffect(() => {
    if (open) {
      setStep("send");
      verifyForm.reset({ code: "" });
    }
  }, [open, verifyForm]);

  const handleSendCode = async () => {
    setSending(true);
    try {
      const res = await apiFetch("/api/profile/verify-email/send-code", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Failed to send verification code.",
        );
      }
      successToast(
        "Verification Code Sent",
        data.message || `Code sent to ${email}`,
      );
      setStep("confirm");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to send verification code.";
      errorToast("Error", msg);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmCode = verifyForm.handleSubmit(async ({ code }) => {
    if (!code.trim()) {
      errorToast(
        "Code Required",
        "Please enter the 6-digit verification code.",
      );
      return;
    }
    setConfirming(true);
    try {
      const res = await apiFetch("/api/profile/verify-email/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Invalid verification code.");
      }
      successToast(
        "Email Verified",
        "Your email address has been successfully verified!",
      );
      onVerified();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Verification failed.";
      errorToast("Error", msg);
    } finally {
      setConfirming(false);
    }
  });

  return (
    <Modal open={open} title="Verify Email Address" onClose={onClose}>
      {step === "send" ? (
        <div className="space-y-4 pt-1">
          <div className="profile-reset-content">
            <div className="profile-reset-icon text-teal-600 bg-teal-500/10">
              <Mail />
            </div>
            <p>
              We will send a 6-digit verification code to{" "}
              <strong>{email}</strong> to verify your account email address.
            </p>
          </div>
          <div className="profile-modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="profile-button profile-button-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendCode}
              disabled={sending}
              className="profile-button profile-button-primary"
            >
              {sending ? "Sending code..." : "Send Verification Code"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleConfirmCode} className="space-y-4 pt-1">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Please enter the 6-digit verification code sent to{" "}
            <strong>{email}</strong>. Be sure to check your inbox and spam/junk
            folder:
          </p>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              6-Digit Code
            </label>
            <Controller
              control={verifyForm.control}
              name="code"
              render={({ field }) => (
                <Input
                  type="text"
                  maxLength={6}
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 123456"
                  className="w-full text-center tracking-widest font-mono text-lg py-2 h-11 border border-border rounded-lg bg-background text-foreground"
                  autoFocus
                />
              )}
            />
          </div>

          <div className="profile-modal-actions">
            <button
              type="button"
              onClick={() => setStep("send")}
              className="profile-button profile-button-secondary"
            >
              Resend Code
            </button>
            <button
              type="submit"
              disabled={confirming || watchedCode.length < 6}
              className="profile-button profile-button-primary disabled:opacity-50"
            >
              {confirming ? "Verifying..." : "Confirm & Verify"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function ResetPasswordModal({
  open,
  email,
  onClose,
  onPasswordResetSuccess,
}: {
  open: boolean;
  email: string;
  onClose: () => void;
  onPasswordResetSuccess?: () => void;
}) {
  const [step, setStep] = useState<"send" | "confirm">("send");
  const [showPassword, setShowPassword] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const resetForm = useForm({
    defaultValues: {
      code: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const watchedResetCode = useWatch({ control: resetForm.control, name: "code" }) ?? "";
  const watchedNewPassword = useWatch({ control: resetForm.control, name: "newPassword" }) ?? "";

  useEffect(() => {
    if (open) {
      setStep("send");
      resetForm.reset({
        code: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  }, [open, resetForm]);

  const handleSendResetCode = async () => {
    setSending(true);
    try {
      const res = await apiFetch("/api/profile/reset-password/request", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to send reset code.");
      }
      successToast(
        "Reset Code Sent",
        data.message || `Reset code sent to ${email}`,
      );
      setStep("confirm");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to request password reset.";
      errorToast("Error", msg);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmReset = resetForm.handleSubmit(async ({ code, newPassword, confirmPassword }) => {
    if (!code.trim()) {
      errorToast(
        "Validation Error",
        "Please enter the verification code sent to your email.",
      );
      return;
    }
    if (newPassword.length < 6) {
      errorToast(
        "Validation Error",
        "New password must be at least 6 characters.",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      errorToast("Validation Error", "Passwords do not match.");
      return;
    }

    setConfirming(true);
    try {
      const res = await apiFetch("/api/profile/reset-password/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          newPassword: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to reset password.");
      }
      successToast(
        "Password Reset",
        "Your password has been successfully reset! You can now use your new password.",
      );
      onPasswordResetSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to reset password.";
      errorToast("Error", msg);
    } finally {
      setConfirming(false);
    }
  });

  return (
    <Modal open={open} title="Reset Password via Email" onClose={onClose}>
      {step === "send" ? (
        <div className="space-y-4 pt-1">
          <div className="profile-reset-content">
            <div className="profile-reset-icon">
              <KeyRound />
            </div>
            <p>
              We will send a password reset verification code to{" "}
              <strong>{email}</strong>. You can then set a new password for your
              account.
            </p>
          </div>
          <div className="profile-modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="profile-button profile-button-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendResetCode}
              disabled={sending}
              className="profile-button profile-button-primary"
            >
              <Mail size={17} />{" "}
              {sending ? "Sending code..." : "Send Reset Code"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleConfirmReset} className="space-y-4 pt-1">
          <p className="text-xs text-muted-foreground">
            Enter the reset code sent to <strong>{email}</strong> and your new
            password.
          </p>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              Verification Code
            </label>
            <Controller
              control={resetForm.control}
              name="code"
              render={({ field }) => (
                <Input
                  type="text"
                  maxLength={6}
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 123456"
                  className="w-full text-center tracking-widest font-mono text-lg py-2 h-11 border border-border rounded-lg bg-background text-foreground"
                  autoFocus
                />
              )}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              New Password
            </label>
            <div className="relative flex items-center">
              <Controller
                control={resetForm.control}
                name="newPassword"
                render={({ field }) => (
                  <Input
                    {...field}
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 6 characters"
                    className="w-full h-10 py-2 px-3 border border-border rounded-lg bg-background text-foreground pr-10 text-sm"
                  />
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              Confirm New Password
            </label>
            <Controller
              control={resetForm.control}
              name="confirmPassword"
              render={({ field }) => (
                <Input
                  {...field}
                  type={showPassword ? "text" : "password"}
                  placeholder="Confirm password"
                  className="w-full h-10 py-2 px-3 border border-border rounded-lg bg-background text-foreground text-sm"
                />
              )}
            />
          </div>

          <div className="profile-modal-actions">
            <button
              type="button"
              onClick={() => setStep("send")}
              className="profile-button profile-button-secondary"
            >
              Resend Code
            </button>
            <button
              type="submit"
              disabled={confirming || watchedResetCode.length < 6 || watchedNewPassword.length < 6}
              className="profile-button profile-button-primary disabled:opacity-50"
            >
              {confirming ? "Resetting..." : "Set New Password"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function PreferencesModal({
  open,
  preferences,
  pushPermission,
  pushBusy,
  onEnableBrowserPush,
  onSendTestPush,
  onClose,
  onSave,
}: {
  open: boolean;
  preferences: NotificationPreferences;
  pushPermission: PushPermissionState;
  pushBusy: boolean;
  onEnableBrowserPush: () => void;
  onSendTestPush: () => void;
  onClose: () => void;
  onSave: (preferences: NotificationPreferences) => Promise<void>;
}) {
  const [draft, setDraft] = useState<NotificationPreferences>(() => ({
    ...preferences,
    securityAlerts: true,
  }));

  if (!open) return null;

  return (
    <Modal open={open} title="Notification preferences" onClose={onClose}>
      <div className="profile-modal-form">
        <NotificationPreferenceSwitches
          preferences={draft}
          onChange={setDraft}
          pushPermission={pushPermission}
          pushBusy={pushBusy}
          onEnableBrowserPush={onEnableBrowserPush}
          onSendTestPush={onSendTestPush}
        />
        <div className="profile-modal-actions">
          <button
            type="button"
            onClick={onClose}
            className="profile-button profile-button-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="profile-button profile-button-primary"
          >
            <Save size={17} /> Save preferences
          </button>
        </div>
      </div>
    </Modal>
  );
}

function GuestRoomRequestModal({
  roomNumber,
  roomName,
  onClose,
  onSuccess,
}: {
  roomNumber: string;
  roomName: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{
    requestType: "Housekeeping" | "Amenity" | "Maintenance";
    title: string;
    details: string;
    urgency: "Normal" | "Urgent";
  }>({
    defaultValues: {
      requestType: "Housekeeping",
      title: "",
      details: "",
      urgency: "Normal",
    },
  });

  const requestType = useWatch({ control, name: "requestType" }) ?? "Housekeeping";
  const title = useWatch({ control, name: "title" }) ?? "";

  const presets = {
    Housekeeping: ["Make Up Room / Clean Now", "Fresh Bed Linens & Sheets", "Evening Turndown Service", "Floor Vacuuming"],
    Amenity: ["Extra Bath Towels & Mats", "Dental & Shaving Kit", "Bottled Drinking Water", "Extra Pillows & Blanket", "Coffee & Tea Replenishment"],
    Maintenance: ["Air Conditioning / Heating Issue", "Bathroom Plumbing / Faucet Leak", "Lighting / Power Outlet Issue", "TV / Remote / Wi-Fi Glitch", "Door Lock / Keycard Check"],
  };

  const onSubmitRequest = async (values: {
    requestType: "Housekeeping" | "Amenity" | "Maintenance";
    title: string;
    details: string;
    urgency: "Normal" | "Urgent";
  }) => {
    if (!values.title.trim()) {
      errorToast("Please specify what assistance you require.");
      return;
    }
    try {
      const res = await submitGuestRoomRequest({
        type: values.requestType,
        title: values.title.trim(),
        details: values.details.trim(),
        urgency: values.urgency,
      });
      successToast(res.message || "Your request was received by hotel staff.");
      onSuccess();
    } catch (err: unknown) {
      errorToast(err instanceof Error ? err.message : "Failed to submit request.");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-lg sm:max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4 gap-0"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-primary font-bold text-sm">
            <Sparkles className="size-4" />
            In-Room Guest Assistance
          </DialogTitle>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full p-1 text-muted-foreground hover:bg-muted"
            aria-label="Close assistance dialog"
          >
            ✕
          </button>
        </div>

        <div className="rounded-2xl border border-border bg-muted/40 p-3 text-xs">
          <p className="text-muted-foreground">
            Current Stay: <strong className="text-foreground">Room #{roomNumber}</strong> ({roomName})
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmitRequest)} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(["Housekeeping", "Amenity", "Maintenance"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setValue("requestType", t);
                  setValue("title", "");
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  requestType === t
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-muted text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {t === "Housekeeping" ? "Room Cleaning" : t === "Amenity" ? "Amenities" : "Maintenance"}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Quick Selection Presets
            </label>
            <div className="flex flex-wrap gap-1.5">
              {presets[requestType].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setValue("title", item)}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    title === item
                      ? "bg-primary/10 border-primary text-primary font-bold"
                      : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Request Title / Item *
            </label>
            <Input
              required
              placeholder="e.g. 2 Extra Bath Towels, Fix bathroom drain..."
              {...register("title", { required: true })}
              className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs md:text-xs text-foreground"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Urgency
              </label>
              <Controller
                name="urgency"
                control={control}
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={(v) => field.onChange(v as "Normal" | "Urgent")}
                    className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground"
                    options={[
                      { value: "Normal", label: "Normal (Within 1 hour)" },
                      { value: "Urgent", label: "Urgent (Immediate attention)" },
                    ]}
                  />
                )}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Notes / Room Instructions
              </label>
              <Input
                placeholder="e.g. Please ring bell twice..."
                {...register("details")}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs md:text-xs text-foreground"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {isSubmitting ? "Sending..." : "Submit to Hotel Staff"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
