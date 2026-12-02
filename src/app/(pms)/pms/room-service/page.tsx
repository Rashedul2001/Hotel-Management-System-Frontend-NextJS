"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Utensils,
  RefreshCw,
  ShoppingBag,
  ChefHat,
  Clock,
  CheckCircle2,
  XCircle,
  Wallet,
  Building2,
  Users,
  ArrowRight,
  Flame,
  Leaf,
  Loader2,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getRestaurantDashboard,
  updateRestaurantOrderStatus,
  type RestaurantDashboardData,
  type RestaurantRecentOrder,
} from "@/lib/restaurant-api";
import { formatBdTime } from "@/lib/date-utils";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { toast } from "sonner";

export default function RestaurantDashboardPage() {
  const { hasAnyRole } = useAuth();
  const canManageMenu = hasAnyRole([
    ROLES.SUPER_ADMIN,
    ROLES.ADMIN,
    ROLES.RESTAURANT_MANAGER,
  ]);

  const [data, setData] = useState<RestaurantDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"feed" | "categories" | "team">("feed");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const dashboard = await getRestaurantDashboard();
      setData(dashboard);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load restaurant dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadDashboard();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadDashboard]);

  const handleQuickStatus = async (order: RestaurantRecentOrder, nextStatus: "InPreparation" | "Delivered") => {
    try {
      setUpdatingOrderId(order.id);
      const willSettlePaid =
        nextStatus === "Delivered" &&
        (order.paymentMethod === "Cash" ||
          order.paymentMethod === "Card" ||
          order.paymentStatus === "PendingPayment");

      await updateRestaurantOrderStatus(
        order.id,
        nextStatus,
        willSettlePaid ? "Paid" : undefined
      );
      toast.success(
        nextStatus === "Delivered" && willSettlePaid
          ? `Order #${order.orderNumber} delivered and settled (৳${order.totalAmount.toLocaleString()}).`
          : `Order #${order.orderNumber} marked ${nextStatus}.`
      );
      await loadDashboard();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Utensils className="size-4" />
            Culinary & Dining Operations
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Restaurant Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time overview of kitchen ticket queue, in-room dining revenue, menu catalog health, and restaurant staff workload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            disabled={loading}
            className="rounded-xl gap-2"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Link href="/pms/room-service/orders">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl gap-2 border-primary/30 text-primary hover:bg-primary/5"
            >
              <ShoppingBag className="size-4" />
              Room Service Requests
            </Button>
          </Link>

          {canManageMenu && (
            <Link href="/pms/room-service/menu">
              <Button
                size="sm"
                className="rounded-xl gap-2 bg-primary text-primary-foreground font-semibold shadow-sm"
              >
                <ChefHat className="size-4" />
                Menu Catalog & F&B
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Orders
          </span>
          <div className="text-2xl font-black text-foreground">
            {summary?.totalOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {summary?.todayOrders ?? 0} placed today
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
            Pending Kitchen
          </span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {summary?.pendingOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">Awaiting chef pickup</p>
        </div>

        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            In Preparation
          </span>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {summary?.inPreparationOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Avg {summary?.averagePrepMinutes ?? 0}m prep time
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Delivered
          </span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {summary?.deliveredOrders ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {summary?.cancelledOrders ?? 0} cancelled total
          </p>
        </div>

        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">
            F&B Revenue
          </span>
          <div className="text-2xl font-black text-foreground">
            ৳{(summary?.totalRevenue ?? 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">
            ৳{(summary?.todayRevenue ?? 0).toLocaleString()} today
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Menu Health
          </span>
          <div className="text-2xl font-black text-foreground">
            {summary?.availableMenuItems ?? 0}
            <span className="text-sm font-semibold text-muted-foreground">
              /{summary?.totalMenuItems ?? 0}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {summary?.unavailableMenuItems ?? 0} unavailable
          </p>
        </div>
      </div>

      {/* Settlement & Culinary Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground">Direct Paid F&B</span>
            <p className="text-xl font-bold text-foreground">
              ৳{(summary?.directPaidRevenue ?? 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">Cash, card & gateway settled</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600">
            <Wallet className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground">Room Folio Charges</span>
            <p className="text-xl font-bold text-foreground">
              ৳{(summary?.roomChargeRevenue ?? 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">Posted to guest room folios</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600">
            <Building2 className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground">Dietary Mix</span>
            <div className="flex items-center gap-3 text-sm font-bold text-foreground pt-0.5">
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <Leaf className="size-4" />
                {summary?.vegMenuItems ?? 0} Veg
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600">
                <Flame className="size-4" />
                {summary?.spicyMenuItems ?? 0} Spicy
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Active culinary catalog coverage</p>
          </div>
          <div className="p-3 rounded-xl bg-primary/10 text-primary">
            <UtensilsCrossed className="size-5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "feed" | "categories" | "team")}
      >
        <TabsList className="h-auto bg-transparent p-0 flex items-center gap-2 border-b border-border pb-3 w-full justify-start rounded-none flex-wrap">
          <TabsTrigger
            value="feed"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <Clock className="size-4" />
            Live Kitchen Feed
          </TabsTrigger>

          <TabsTrigger
            value="categories"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <ChefHat className="size-4" />
            Category & Menu Breakdown
          </TabsTrigger>

          <TabsTrigger
            value="team"
            className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-bold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            <Users className="size-4" />
            Restaurant Brigade ({data?.staffWorkload.length ?? 0})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading && !data ? (
        <div className="py-16 flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          <span className="text-sm font-medium">Loading culinary operations metrics...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: LIVE KITCHEN FEED */}
          {activeTab === "feed" && (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Recent Kitchen & Room Service Tickets</h2>
                  <p className="text-xs text-muted-foreground">
                    Latest {data?.recentOrders.length ?? 0} dining orders sorted by timestamp
                  </p>
                </div>
                <Link
                  href="/pms/room-service/orders"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  Open Full Order Queue
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/40 border-b border-border text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Order</th>
                      <th className="px-4 py-3">Destination & Guest</th>
                      <th className="px-4 py-3">Dishes</th>
                      <th className="px-4 py-3">Amount & Settlement</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Placed At</th>
                      <th className="px-5 py-3 text-right">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {!data?.recentOrders.length ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                          No restaurant or in-room dining orders recorded yet.
                        </td>
                      </tr>
                    ) : (
                      data.recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-3.5">
                            <span className="font-mono font-bold text-foreground">
                              #{order.orderNumber}
                            </span>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                              {order.orderCategory}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-foreground">{order.destination}</div>
                            {order.guestName && (
                              <div className="text-xs text-muted-foreground">{order.guestName}</div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 max-w-xs">
                            <p className="text-xs text-foreground line-clamp-2">{order.itemsSummary}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-foreground">
                              ৳{order.totalAmount.toLocaleString()}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              {order.paymentMethod || "RoomCharge"} · {order.paymentStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                order.status === "Delivered"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : order.status === "InPreparation"
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                  : order.status === "Cancelled"
                                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                  : "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20"
                              }`}
                            >
                              {order.status === "Delivered" && <CheckCircle2 className="size-3" />}
                              {order.status === "Cancelled" && <XCircle className="size-3" />}
                              {order.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                            {formatBdTime(order.orderTime)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {order.status === "Pending" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleQuickStatus(order, "InPreparation")}
                                className="h-7 text-xs text-amber-600 hover:text-amber-700"
                              >
                                {updatingOrderId === order.id ? "Updating..." : "Start Prep"}
                              </Button>
                            )}
                            {order.status === "InPreparation" && (
                              <Button
                                size="sm"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleQuickStatus(order, "Delivered")}
                                className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                {updatingOrderId === order.id ? "Updating..." : "Mark Delivered"}
                              </Button>
                            )}
                            {(order.status === "Delivered" || order.status === "Cancelled") && (
                              <span className="text-xs text-muted-foreground">Completed</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: CATEGORY & MENU BREAKDOWN */}
          {activeTab === "categories" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Service Channel & Order Volume</h3>
                    <p className="text-xs text-muted-foreground">Distribution across dining outlets & room service</p>
                  </div>
                  <Link href="/pms/room-service/orders" className="text-xs font-semibold text-primary hover:underline">
                    View Orders
                  </Link>
                </div>

                {!data?.orderCategories.length ? (
                  <p className="text-xs text-muted-foreground py-8 text-center">No order category data yet.</p>
                ) : (
                  <div className="space-y-3">
                    {data.orderCategories.map((cat) => (
                      <div
                        key={cat.category}
                        className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-foreground">{cat.category}</p>
                          <p className="text-xs text-muted-foreground">{cat.count} order(s)</p>
                        </div>
                        <span className="text-sm font-bold text-primary">
                          ৳{cat.revenue.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Menu Catalog by Category</h3>
                    <p className="text-xs text-muted-foreground">Active availability & average pricing per course</p>
                  </div>
                  {canManageMenu && (
                    <Link href="/pms/room-service/menu" className="text-xs font-semibold text-primary hover:underline">
                      Manage Menu Catalog & F&B
                    </Link>
                  )}
                </div>

                {!data?.menuCategories.length ? (
                  <p className="text-xs text-muted-foreground py-8 text-center">No menu categories populated yet.</p>
                ) : (
                  <div className="space-y-3">
                    {data.menuCategories.map((cat) => (
                      <div
                        key={cat.category}
                        className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-foreground">{cat.category}</p>
                          <p className="text-xs text-muted-foreground">
                            {cat.availableItems} of {cat.totalItems} dish(es) live
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-foreground">
                          Avg ৳{Math.round(cat.avgPrice).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: RESTAURANT BRIGADE */}
          {activeTab === "team" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {!data?.staffWorkload.length ? (
                <div className="col-span-full rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                  No staff assigned to the Restaurant or Food & Beverage department yet.
                </div>
              ) : (
                data.staffWorkload.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-2xl border border-border bg-card p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-foreground">{member.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          {member.staffCode} · {member.departmentName || "Restaurant"}
                        </p>
                      </div>
                      {member.shift && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                          {member.shift} Shift
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2">
                        <span className="text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-400">
                          Active Orders
                        </span>
                        <p className="text-lg font-black text-amber-600 dark:text-amber-400">
                          {member.activeTasks}
                        </p>
                      </div>
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2">
                        <span className="text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                          Completed
                        </span>
                        <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                          {member.completedTasks}
                        </p>
                      </div>
                    </div>

                    {(member.phone || member.email) && (
                      <div className="text-xs text-muted-foreground space-y-0.5 border-t border-border pt-2.5">
                        {member.phone && <p>{member.phone}</p>}
                        {member.email && <p className="truncate">{member.email}</p>}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
