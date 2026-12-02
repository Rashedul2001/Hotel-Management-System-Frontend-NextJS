import { apiFetch } from "@/lib/api";

export interface RestaurantDashboardSummary {
  totalOrders: number;
  pendingOrders: number;
  inPreparationOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  todayOrders: number;
  todayRevenue: number;
  totalRevenue: number;
  directPaidRevenue: number;
  roomChargeRevenue: number;
  totalMenuItems: number;
  availableMenuItems: number;
  unavailableMenuItems: number;
  vegMenuItems: number;
  spicyMenuItems: number;
  averagePrepMinutes: number;
}

export interface RestaurantOrderCategoryMetric {
  category: string;
  count: number;
  revenue: number;
}

export interface RestaurantMenuCategoryMetric {
  category: string;
  totalItems: number;
  availableItems: number;
  avgPrice: number;
}

export interface RestaurantStaffWorkload {
  id: string;
  staffCode: string;
  userId?: string | null;
  fullName: string;
  phone?: string | null;
  email?: string | null;
  shift?: string | null;
  departmentName?: string | null;
  activeTasks: number;
  completedTasks: number;
}

export interface RestaurantRecentOrder {
  id: string;
  orderNumber: string;
  bookingId?: string | null;
  destination: string;
  itemsSummary: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  orderCategory: string;
  orderTime: string;
  deliveredAt?: string | null;
  guestName?: string | null;
}

export interface RestaurantDashboardData {
  summary: RestaurantDashboardSummary;
  orderCategories: RestaurantOrderCategoryMetric[];
  menuCategories: RestaurantMenuCategoryMetric[];
  staffWorkload: RestaurantStaffWorkload[];
  recentOrders: RestaurantRecentOrder[];
}

export async function getRestaurantDashboard(): Promise<RestaurantDashboardData> {
  const res = await apiFetch("/api/food/dashboard", { cache: "no-store" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to load restaurant operations dashboard");
  }
  return res.json();
}

export async function updateRestaurantOrderStatus(
  orderId: string,
  status: "Pending" | "InPreparation" | "Delivered" | "Cancelled" | string,
  paymentStatus?: string
): Promise<void> {
  const res = await apiFetch(`/api/food/orders/${orderId}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status,
      ...(paymentStatus ? { paymentStatus } : {}),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update order status");
  }
}
