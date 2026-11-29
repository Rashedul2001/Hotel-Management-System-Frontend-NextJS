import { apiFetch } from "@/lib/api";
import { normalizeToBdAmPm } from "@/lib/date-utils";
import type { HotelInfoResponse } from "@/lib/settings-api";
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

export const DEFAULT_HOTEL_INFO: HotelInfoResponse = {
  hotelName: "Hotel Velora",
  tagline: "Luxury Sanctuary & Unrivaled Hospitality",
  address: "Sobujbag, Savar Bus Stand, Savar, Dhaka, Bangladesh",
  phone: "+880 1700-000000",
  email: "concierge@hotelvelora.com",
  checkInTime: "2:00 PM",
  checkOutTime: "12:00 PM",
  currency: "BDT",
};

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
