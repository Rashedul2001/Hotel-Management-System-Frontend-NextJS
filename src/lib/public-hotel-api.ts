import { apiFetch } from "@/lib/api";
import { normalizeToBdAmPm } from "@/lib/date-utils";
import type {
  DirectDepartmentContact,
  HotelInfoResponse,
  HotelSocialLinks,
} from "@/lib/settings-api";
import type { Room, RoomSummaryCounts } from "@/types/room";

export interface PublicRoomType {
  id: number;
  name: string;
  description?: string | null;
  basePrice: number;
  defaultCapacity: number;
  imageUrl?: string | null;
  createdAt: string;
  roomsCount: number;
  availableRoomsCount: number;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
}

export interface PublicAmenity {
  id: number;
  name: string;
}

export interface PublicFoodItem {
  id: string;
  name: string;
  description: string;
  category: string;
  subCategory: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  preparationTimeMinutes: number;
}

export interface PublicFoodCategoryGroup {
  category: string;
  subCategories: string[];
}

export interface PublicRoomsOverview {
  totalRooms: number;
  rooms: Room[];
  summaryCounts?: RoomSummaryCounts;
}

export const DEFAULT_DIRECT_DEPARTMENTS: DirectDepartmentContact[] = [
  {
    title: "Front Desk & Support",
    description: "Available 24/7 for guest assistance and check-in inquiries.",
    phone: "+880 1700-000001",
    email: "frontdesk@velorahotels.com",
  },
  {
    title: "Concierge Services",
    description: "Airport transfers, local tours, and customized guest itineraries.",
    phone: "+880 1700-000002",
    email: "concierge@velorahotels.com",
  },
  {
    title: "Events & Catering",
    description: "Dedicated team for corporate conferences, weddings, and private galas.",
    phone: "+880 1700-000003",
    email: "events@velorahotels.com",
  },
];

export const DEFAULT_SOCIAL_LINKS: HotelSocialLinks = {
  instagram: "https://instagram.com",
  facebook: "https://facebook.com",
  twitter: "https://x.com",
  linkedin: "https://linkedin.com",
  youtube: "",
};

export const DEFAULT_HOTEL_INFO: HotelInfoResponse = {
  hotelName: "Hotel Velora",
  tagline: "Luxury Sanctuary & Unrivaled Hospitality",
  address: "Sobujbag, Savar Bus Stand, Savar, Dhaka, Bangladesh",
  phone: "+880 1700-000000",
  email: "concierge@hotelvelora.com",
  checkInTime: "2:00 PM",
  checkOutTime: "12:00 PM",
  currency: "BDT",
  frontDeskPhone: "+880 1700-000001",
  frontDeskEmail: "frontdesk@velorahotels.com",
  privacyEmail: "privacy@velorahotels.com",
  supportEmail: "staff@hotelvelora.com",
  fallbackGuestEmail: "guest@velorahotels.com",
  fallbackGuestPhone: "+880 1700-000000",
  frontDeskHours: "Front Desk: 24 Hours / 7 Days",
  conciergeHours: "Concierge: 7:00 AM – 10:00 PM",
  directDepartments: DEFAULT_DIRECT_DEPARTMENTS,
  socialLinks: DEFAULT_SOCIAL_LINKS,
};

export interface ActiveInHouseStay {
  isInHotel: boolean;
  bookingId?: string;
  roomNumber?: string;
  roomName?: string;
  checkIn?: string;
  checkOut?: string;
  guestName?: string;
}

export async function checkActiveInHouseStay(): Promise<ActiveInHouseStay> {
  try {
    const res = await apiFetch("/api/food/active-stay", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return { isInHotel: false };
    const data = (await res.json()) as Partial<ActiveInHouseStay>;
    return { isInHotel: Boolean(data?.isInHotel), ...data };
  } catch {
    return { isInHotel: false };
  }
}

export function formatTime12Hour(value: string | undefined): string {
  return normalizeToBdAmPm(value, "2:00 PM");
}

export async function safeLoad<T>(fetcher: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fetcher();
  } catch {
    return fallback;
  }
}

export async function getPublicRoomTypes(): Promise<PublicRoomType[]> {
  const res = await apiFetch("/api/room-types", { method: "GET", cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function getPublicAmenities(): Promise<PublicAmenity[]> {
  const res = await apiFetch("/api/rooms/amenities", { method: "GET", cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function getPublicRooms(pageSize: number = 12): Promise<PublicRoomsOverview> {
  const res = await apiFetch(`/api/rooms?pageNumber=1&pageSize=${pageSize}&sortBy=rating&isAscending=false`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) return { totalRooms: 0, rooms: [] };
  const data = await res.json();
  return {
    totalRooms: typeof data?.totalRooms === "number" ? data.totalRooms : 0,
    rooms: Array.isArray(data?.rooms) ? data.rooms : [],
    summaryCounts: data?.summaryCounts,
  };
}

export async function getPublicFoodMenu(): Promise<PublicFoodItem[]> {
  const res = await apiFetch("/api/food", { method: "GET", cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function getPublicFoodCategories(): Promise<PublicFoodCategoryGroup[]> {
  const res = await apiFetch("/api/food/categories", { method: "GET", cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}
