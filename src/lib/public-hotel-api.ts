import { apiFetch } from "@/lib/api";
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
  checkInTime: "14:00",
  checkOutTime: "12:00",
  currency: "BDT",
};

export function formatTime12Hour(hhmm: string | undefined): string {
  if (!hhmm) return "2:00 PM";
  const parts = hhmm.trim().split(":");
  const hourNum = Number.parseInt(parts[0] ?? "", 10);
  const minuteNum = Number.parseInt(parts[1] ?? "0", 10);
  if (Number.isNaN(hourNum)) return hhmm;

  const period = hourNum >= 12 ? "PM" : "AM";
  const displayHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
  const displayMinute = String(Number.isNaN(minuteNum) ? 0 : minuteNum).padStart(2, "0");
  return `${displayHour}:${displayMinute} ${period}`;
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
