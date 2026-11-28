import { apiFetch } from "@/lib/api";

export interface GuestDirectoryItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  nationality: string;
  loyaltyTier: string;
  loyaltyPoints: number;
  isVip: boolean;
  totalStays: number;
  totalNights: number;
  totalSpent: number;
  lastStayDate?: string | null;
  preferredRoomType?: string | null;
  preferredBedType?: string | null;
  smokingPreference?: string | null;
  accessibilityNeeds?: string | null;
  profilePictureUrl?: string | null;
  createdAt: string;
}

export interface GuestDetailResponse {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  profilePictureUrl?: string | null;
  createdAt: string;
  profile?: {
    loyaltyTier: string;
    loyaltyPoints: number;
    preferredRoomType?: string | null;
    preferredBedType?: string | null;
    preferredFloor?: string | null;
    smokingPreference?: string | null;
    accessibilityNeeds?: string | null;
    about?: string | null;
    city?: string | null;
    country?: string | null;
    address?: string | null;
  } | null;
  bookings: Array<{
    id: string;
    confirmationNumber: string;
    roomNumber: number;
    roomName: string;
    roomCategory: string;
    checkInDate: string;
    checkOutDate: string;
    totalPrice: number;
    status: string;
    bookingSource: string;
    isPaid: boolean;
    specialRequests?: string | null;
    createdAt: string;
  }>;
  reviews: Array<{
    id: number;
    rating: number;
    comment: string;
    createdAt: string;
    roomNumber: number;
    roomName: string;
  }>;
}

export interface GuestFeedbackResponse {
  averageRating: number;
  totalReviews: number;
  reviews: Array<{
    id: number;
    userId: string;
    userName: string;
    userAvatar?: string | null;
    bookingId?: string | null;
    rating: number;
    comment: string;
    createdAt: string;
    roomId: string;
    roomNumber: number;
    roomName: string;
    roomCategory: string;
  }>;
}

export async function getGuests(params?: {
  search?: string;
  tier?: string;
  vipOnly?: boolean;
}): Promise<GuestDirectoryItem[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.tier && params.tier !== "all") qs.set("tier", params.tier);
  if (params?.vipOnly) qs.set("vipOnly", "true");
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/guests${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch guests directory");
  return res.json();
}

export async function getGuestDetails(userId: string): Promise<GuestDetailResponse> {
  const res = await apiFetch(`/api/guests/${userId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch guest details");
  return res.json();
}

export async function updateGuestLoyalty(
  userId: string,
  loyaltyTier: string,
  loyaltyPoints?: number
): Promise<void> {
  const res = await apiFetch(`/api/guests/${userId}/loyalty`, {
    method: "PUT",
    body: JSON.stringify({ loyaltyTier, loyaltyPoints }),
  });
  if (!res.ok) throw new Error("Failed to update loyalty tier");
}

export async function updateGuestPreferences(
  userId: string,
  prefs: {
    preferredRoomType?: string;
    preferredBedType?: string;
    preferredFloor?: string;
    smokingPreference?: string;
    accessibilityNeeds?: string;
    about?: string;
  }
): Promise<void> {
  const res = await apiFetch(`/api/guests/${userId}/preferences`, {
    method: "PUT",
    body: JSON.stringify(prefs),
  });
  if (!res.ok) throw new Error("Failed to update guest preferences");
}

export async function getGuestFeedback(minRating?: number): Promise<GuestFeedbackResponse> {
  const suffix = minRating ? `?minRating=${minRating}` : "";
  const res = await apiFetch(`/api/guests/feedback${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch guest feedback");
  return res.json();
}
