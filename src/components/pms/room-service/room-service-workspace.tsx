"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import {
  UtensilsCrossed,
  Plus,
  RefreshCw,
  Clock,
  Edit,
  Trash2,
  Leaf,
  Flame,
  ChefHat,
  ShoppingBag,
  Building,
  Loader2,
  Tag,
  LayoutDashboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiFetch } from "@/lib/api";
import { formatBdTime } from "@/lib/date-utils";
import { useAuth } from "@/providers/AuthContext";
import { ROLES } from "@/lib/roles";
import { toast } from "sonner";

interface FoodItem {
  id: string;
  name: string;
  description: string;
  category: string;
  subCategory?: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  preparationTimeMinutes: number;
  createdAt: string;
}

interface RoomServiceOrder {
  id: string;
  orderNumber: string;
  bookingId?: string;
  destination: string;
  itemsSummary: string;
  totalAmount: number;
  status: string; // "Pending" | "InPreparation" | "Delivered" | "Cancelled"
  paymentStatus: string; // "RoomCharge" | "PendingPayment" | "Paid"
  paymentMethod?: string; // "RoomCharge" | "Cash" | "Card" | "SSLCommerz"
  orderCategory?: string; // "InRoomDining" | "Restaurant" | "Snacks & Refreshment" | "Beverages & Bar" | "VIP Amenities"
  orderTime: string;
  deliveredAt?: string;
  guestName?: string;
}

const CATEGORIES = [
  "All",
  "Breakfast",
  "Main Courses",
  "Snacks",
  "Curd & Dairy",
  "Desserts",
  "Beverages",
];

const SUBCATEGORIES: Record<string, string[]> = {
  Breakfast: ["Continental", "Bengali Classic", "Pancakes & Waffles", "Eggs & Omelettes", "Healthy Bowls"],
  "Main Courses": ["Steaks & Grills", "Curries & Rice", "Seafood", "Pasta & Italian", "Biryani Specials"],
  Snacks: ["Finger Food", "Soups & Salads", "Sandwiches & Burgers", "Dim Sum"],
  "Curd & Dairy": [
    "Traditional Sweet Curd / Mishti Doi",
    "Greek Yogurt Parfait",
    "Spiced Masala Raita",
    "Artisanal Cheese Platter",
    "Fresh Labneh Bowl",
  ],
  Desserts: ["Cakes & Pastries", "Traditional Sweets", "Ice Cream & Sorbets", "Puddings"],
  Beverages: ["Fresh Juices & Smoothies", "Signature Mocktails", "Hot Teas & Coffees", "Soft Drinks & Mineral Water"],
};

const ORDER_CATEGORIES = [
  "All",
  "InRoomDining",
  "Restaurant",
  "Snacks & Refreshment",
  "Beverages & Bar",
  "VIP Amenities",
];

export interface RoomServiceWorkspaceProps {
  mode?: "orders" | "menu";
  syncRoutes?: boolean;
}

export function RoomServiceWorkspace({
  mode = "orders",
  syncRoutes = true,
}: RoomServiceWorkspaceProps) {
  const router = useRouter();
  const { hasAnyRole } = useAuth();
  const canManageMenu = hasAnyRole([
    ROLES.SUPER_ADMIN,
    ROLES.ADMIN,
    ROLES.RESTAURANT_MANAGER,
  ]);
  const [localTab, setLocalTab] = useState<"orders" | "menu">(mode);
  const activeTab = syncRoutes ? mode : localTab;

  // Orders State
  const [orders, setOrders] = useState<RoomServiceOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [orderCategoryFilter, setOrderCategoryFilter] = useState("All");

  // Order Create / Edit Modal State
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<RoomServiceOrder | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const orderForm = useForm({
    defaultValues: {
      destination: "Room 101",
      itemsSummary: "",
      total: "850",
      paymentMethod: "RoomCharge",
      orderCategory: "InRoomDining",
      status: "Pending",
      paymentStatus: "RoomCharge",
      guestName: "",
    },
  });

  // Order Delete State
  const [deleteOrderConfirmId, setDeleteOrderConfirmId] = useState<string | null>(null);
  const [deletingOrder, setDeletingOrder] = useState(false);

  // Food Menu State
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSubCategory, setSelectedSubCategory] = useState("All");
  const [foodSearch, setFoodSearch] = useState("");

  // Food Create / Edit Modal State
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [submittingFood, setSubmittingFood] = useState(false);

  const foodForm = useForm({
    defaultValues: {
      name: "",
      description: "",
      category: "Main Courses",
      subCategory: "",
      price: "1200",
      imageUrl: "",
      isAvailable: true,
      isVegetarian: false,
      isSpicy: false,
      prepTime: "20",
    },
  });
  const watchedFoodCategory = useWatch({ control: foodForm.control, name: "category" }) || "Main Courses";

  // Food Delete State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deletingFood, setDeletingFood] = useState(false);

  // Load Orders
  const loadOrders = useCallback(async () => {
    try {
      setOrdersLoading(true);
      const res = await apiFetch("/api/food/orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch {
      toast.error("Failed to load room service orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  // Load Food Items
  const loadFoods = useCallback(async () => {
    try {
      setFoodsLoading(true);
      const res = await apiFetch("/api/food?includeUnavailable=true");
      if (res.ok) {
        const data = await res.json();
        setFoods(data);
      }
    } catch {
      toast.error("Failed to load food menu items.");
    } finally {
      setFoodsLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadOrders();
      void loadFoods();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadOrders, loadFoods]);

  // Update order status (with auto revenue settlement on delivery if Cash or Card)
  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const order = orders.find((o) => o.id === orderId);
      const willSettlePaid =
        newStatus === "Delivered" &&
        (order?.paymentMethod === "Cash" ||
          order?.paymentMethod === "Card" ||
          order?.paymentStatus === "PendingPayment");

      const res = await apiFetch(`/api/food/orders/${orderId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          paymentStatus: willSettlePaid ? "Paid" : undefined,
        }),
      });
      if (!res.ok) throw new Error("Status update failed.");
      const updated = await res.json();

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: newStatus,
                paymentStatus: updated.paymentStatus || (willSettlePaid ? "Paid" : o.paymentStatus),
                deliveredAt: updated.deliveredAt || (newStatus === "Delivered" ? new Date().toISOString() : o.deliveredAt),
              }
            : o
        )
      );

      if (newStatus === "Delivered" && (order?.paymentMethod === "Cash" || order?.paymentMethod === "Card")) {
        toast.success(`Order delivered! ৳${order?.totalAmount.toLocaleString()} payment collected & recorded to cashier revenue.`);
      } else {
        toast.success(`Order status updated to ${newStatus}.`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update order status.");
    }
  };

  // Open Order Modal for Create or Edit
  const openOrderModal = (item?: RoomServiceOrder) => {
    if (item) {
      setEditingOrder(item);
      orderForm.reset({
        destination: item.destination,
        itemsSummary: item.itemsSummary,
        total: String(item.totalAmount),
        paymentMethod: item.paymentMethod || "RoomCharge",
        orderCategory: item.orderCategory || "InRoomDining",
        status: item.status,
        paymentStatus: item.paymentStatus,
        guestName: item.guestName || "",
      });
    } else {
      setEditingOrder(null);
      orderForm.reset({
        destination: "Room 101",
        itemsSummary: "",
        total: "850",
        paymentMethod: "RoomCharge",
        orderCategory: "InRoomDining",
        status: "Pending",
        paymentStatus: "RoomCharge",
        guestName: "",
      });
    }
    setOrderModalOpen(true);
  };

  // Save Order (Create or Update)
  const handleSaveOrder = orderForm.handleSubmit(async (values) => {
    if (!values.destination.trim()) {
      toast.error("Destination or Room number is required.");
      return;
    }
    if (!values.itemsSummary.trim()) {
      toast.error("Items summary is required.");
      return;
    }
    const totalNum = parseFloat(values.total);
    if (isNaN(totalNum) || totalNum <= 0) {
      toast.error("Please enter a valid order amount.");
      return;
    }

    setSubmittingOrder(true);
    try {
      const payload = {
        destination: values.destination.trim(),
        itemsSummary: values.itemsSummary.trim(),
        totalAmount: totalNum,
        paymentMethod: values.paymentMethod,
        orderCategory: values.orderCategory,
        status: values.status,
        paymentStatus: values.paymentStatus,
        guestName: values.guestName.trim() || undefined,
      };

      if (editingOrder) {
        const res = await apiFetch(`/api/food/orders/${editingOrder.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not update order.");
        const updated = await res.json();
        setOrders((prev) =>
          prev.map((o) =>
            o.id === editingOrder.id
              ? {
                  ...o,
                  destination: updated.destination,
                  itemsSummary: updated.itemsSummary,
                  totalAmount: updated.totalAmount,
                  status: updated.status,
                  paymentStatus: updated.paymentStatus,
                  paymentMethod: updated.paymentMethod,
                  orderCategory: updated.orderCategory,
                }
              : o
          )
        );
        toast.success(`Order #${editingOrder.orderNumber} updated successfully.`);
      } else {
        const res = await apiFetch("/api/food/orders/create-manual", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not create manual order.");
        const created = await res.json();
        setOrders((prev) => [created, ...prev]);
        toast.success(`In-Room Dining order #${created.orderNumber} created!`);
      }
      setOrderModalOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save order.");
    } finally {
      setSubmittingOrder(false);
    }
  });

  // Delete Order
  const handleDeleteOrder = async (id: string) => {
    setDeletingOrder(true);
    try {
      const res = await apiFetch(`/api/food/orders/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed.");
      setOrders((prev) => prev.filter((o) => o.id !== id));
      toast.success("Order deleted successfully.");
      setDeleteOrderConfirmId(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete order.");
    } finally {
      setDeletingOrder(false);
    }
  };

  // Open Food Modal for Create or Edit
  const openFoodModal = (item?: FoodItem) => {
    if (item) {
      setEditingFood(item);
      foodForm.reset({
        name: item.name,
        description: item.description || "",
        category: item.category,
        subCategory: item.subCategory || "",
        price: String(item.price),
        imageUrl: item.imageUrl || "",
        isAvailable: item.isAvailable,
        isVegetarian: item.isVegetarian,
        isSpicy: item.isSpicy,
        prepTime: String(item.preparationTimeMinutes || 20),
      });
    } else {
      setEditingFood(null);
      foodForm.reset({
        name: "",
        description: "",
        category: "Main Courses",
        subCategory: SUBCATEGORIES["Main Courses"]?.[0] || "",
        price: "1200",
        imageUrl: "",
        isAvailable: true,
        isVegetarian: false,
        isSpicy: false,
        prepTime: "20",
      });
    }
    setFoodModalOpen(true);
  };

  // Save Food item (POST or PUT)
  const handleSaveFood = foodForm.handleSubmit(async (values) => {
    if (!values.name.trim()) {
      toast.error("Dish name is required.");
      return;
    }
    const priceNum = parseFloat(values.price);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error("Please enter a valid price.");
      return;
    }

    setSubmittingFood(true);
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        category: values.category.trim(),
        subCategory: values.subCategory.trim(),
        price: priceNum,
        imageUrl: values.imageUrl.trim(),
        isAvailable: values.isAvailable,
        isVegetarian: values.isVegetarian,
        isSpicy: values.isSpicy,
        preparationTimeMinutes: parseInt(values.prepTime) || 20,
      };

      if (editingFood) {
        const res = await apiFetch(`/api/food/${editingFood.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not update item.");
        const updated = await res.json();
        setFoods((prev) => prev.map((f) => (f.id === editingFood.id ? updated : f)));
        toast.success(`Dish '${values.name}' updated.`);
      } else {
        const res = await apiFetch("/api/food", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not create item.");
        const created = await res.json();
        setFoods((prev) => [created, ...prev]);
        toast.success(`Dish '${values.name}' added to menu.`);
      }
      setFoodModalOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save dish.");
    } finally {
      setSubmittingFood(false);
    }
  });

  // Delete food item
  const handleDeleteFood = async (id: string) => {
    setDeletingFood(true);
    try {
      const res = await apiFetch(`/api/food/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed.");
      setFoods((prev) => prev.filter((f) => f.id !== id));
      toast.success("Dish removed from menu.");
      setDeleteConfirmId(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete dish.");
    } finally {
      setDeletingFood(false);
    }
  };

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus =
        orderStatusFilter === "all" || o.status.toLowerCase() === orderStatusFilter.toLowerCase();
      const matchCategory =
        orderCategoryFilter === "All" ||
        (o.orderCategory && o.orderCategory.toLowerCase() === orderCategoryFilter.toLowerCase());
      return matchStatus && matchCategory;
    });
  }, [orders, orderStatusFilter, orderCategoryFilter]);

  // Filtered foods
  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      const matchCat =
        selectedCategory === "All" || f.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchSubCat =
        selectedSubCategory === "All" ||
        (f.subCategory && f.subCategory.toLowerCase() === selectedSubCategory.toLowerCase());
      const matchSearch =
        !foodSearch ||
        f.name.toLowerCase().includes(foodSearch.toLowerCase()) ||
        f.description?.toLowerCase().includes(foodSearch.toLowerCase()) ||
        f.subCategory?.toLowerCase().includes(foodSearch.toLowerCase());
      return matchCat && matchSubCat && matchSearch;
    });
  }, [foods, selectedCategory, selectedSubCategory, foodSearch]);

  const activeOrdersCount = orders.filter(
    (o) => o.status === "Pending" || o.status === "InPreparation"
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <UtensilsCrossed className="size-7 text-primary" />
            {activeTab === "menu" ? "Menu Catalog & F&B" : "Room Service Requests & Orders"}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {activeTab === "menu"
              ? "Manage culinary dishes, subcategories, dietary markers, pricing, and live kitchen availability."
              : "Manage live in-room dining orders, kitchen fulfillment status, and settlement totals."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/pms/room-service">
            <Button variant="outline" size="sm" className="gap-2">
              <LayoutDashboard className="size-4" />
              Restaurant Dashboard
            </Button>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadOrders();
              loadFoods();
            }}
            disabled={ordersLoading || foodsLoading}
            className="gap-2"
          >
            <RefreshCw className={`size-4 ${ordersLoading || foodsLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          {activeTab === "orders" ? (
            <Button
              size="sm"
              onClick={() => openOrderModal()}
              className="gap-2 bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4" />
              Create Room Order
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => openFoodModal()}
              className="gap-2 bg-primary text-primary-foreground font-semibold"
            >
              <Plus className="size-4" />
              Add Menu Item
            </Button>
          )}
        </div>
      </div>

      {/* Primary Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          const nextTab = val as "orders" | "menu";
          if (nextTab === "menu" && !canManageMenu) return;
          if (syncRoutes) {
            router.push(nextTab === "menu" ? "/pms/room-service/menu" : "/pms/room-service/orders");
          } else {
            setLocalTab(nextTab);
          }
        }}
        className="gap-0 border-b border-border pb-2"
      >
        <TabsList className="h-auto w-auto justify-start bg-transparent p-0 gap-2">
          <TabsTrigger
            value="orders"
            className="flex-none flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary dark:data-active:bg-primary data-active:text-primary-foreground dark:data-active:text-primary-foreground data-active:shadow-sm"
          >
            <ShoppingBag className="size-4" />
            In-Room Dining Orders ({orders.length})
            {activeOrdersCount > 0 && (
              <span className="size-2 rounded-full bg-amber-400 animate-pulse ml-1" />
            )}
          </TabsTrigger>

          {canManageMenu && (
            <TabsTrigger
              value="menu"
              className="flex-none flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary dark:data-active:bg-primary data-active:text-primary-foreground dark:data-active:text-primary-foreground data-active:shadow-sm"
            >
              <ChefHat className="size-4" />
              Menu Catalog & F&B ({foods.length})
            </TabsTrigger>
          )}
        </TabsList>
      </Tabs>

      {/* TAB 1: LIVE ORDERS */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Order Filters: Status and Category */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Tabs
              value={orderStatusFilter}
              onValueChange={setOrderStatusFilter}
              className="gap-0"
            >
              <TabsList className="h-auto w-auto flex-wrap justify-start bg-transparent p-0 gap-2">
                {[
                  { id: "all", label: "All Orders" },
                  { id: "pending", label: "Pending Kitchen" },
                  { id: "inpreparation", label: "In Preparation" },
                  { id: "delivered", label: "Delivered to Room" },
                  { id: "cancelled", label: "Cancelled" },
                ].map((f) => (
                  <TabsTrigger
                    key={f.id}
                    value={f.id}
                    className="flex-none px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground data-active:bg-secondary dark:data-active:bg-secondary data-active:text-secondary-foreground dark:data-active:text-secondary-foreground data-active:font-bold data-active:border-border!"
                  >
                    {f.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {/* Category Filter */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground font-medium">Category:</span>
              <AppSelect
                value={orderCategoryFilter}
                onValueChange={setOrderCategoryFilter}
                options={ORDER_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-card border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-[11px] uppercase text-muted-foreground font-semibold">
                  <tr>
                    <th className="px-2 py-2.5">Order</th>
                    <th className="px-2 py-2.5">Room / Guest</th>
                    <th className="px-2 py-2.5">Items</th>
                    <th className="px-2 py-2.5">Amount</th>
                    <th className="px-2 py-2.5">Status</th>
                    <th className="px-2 py-2.5">Time</th>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ordersLoading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                        <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-primary" />
                        Loading room service orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                        <ShoppingBag className="size-10 mx-auto mb-2 opacity-30" />
                        No orders match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-muted/30 transition">
                        <td className="px-2 py-2.5 font-bold font-mono text-[11px] text-foreground">
                          <span className="block whitespace-nowrap">{order.orderNumber}</span>
                          <span className="inline-block mt-0.5 text-[10px] font-sans font-semibold px-1 py-0.5 rounded bg-muted text-muted-foreground">
                            {order.orderCategory || "InRoomDining"}
                          </span>
                        </td>
                        <td className="px-2 py-2.5 font-semibold text-foreground">
                          <div className="flex items-center gap-1 whitespace-nowrap">
                            <Building className="size-3 text-primary shrink-0" />
                            {order.destination}
                          </div>
                          {order.guestName && (
                            <span className="text-[11px] text-muted-foreground block mt-0.5 truncate max-w-[95px]">
                              {order.guestName}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2.5 max-w-[125px] text-[11px] text-muted-foreground">
                          <p className="line-clamp-2">{order.itemsSummary}</p>
                        </td>
                        <td className="px-2 py-2.5">
                          <strong className="text-foreground text-xs whitespace-nowrap">
                            ৳{order.totalAmount.toLocaleString()}
                          </strong>
                          <span className="block text-[10px] font-medium text-muted-foreground leading-tight max-w-[85px] truncate">
                            {order.paymentStatus === "Paid" ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                Paid ({order.paymentMethod || "Cash"})
                              </span>
                            ) : order.paymentStatus === "RoomCharge" ? (
                              "Room Folio"
                            ) : (
                              order.paymentMethod || "Cash"
                            )}
                          </span>
                        </td>
                        <td className="px-2 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                              order.status === "Delivered"
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                : order.status === "InPreparation"
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                : order.status === "Cancelled"
                                ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                : "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20"
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="px-2 py-2.5 text-[10px] text-muted-foreground max-w-[78px] leading-tight">
                          {formatBdTime(order.orderTime)}
                        </td>
                        <td className="px-2 py-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {order.status === "Pending" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] text-amber-600 hover:text-amber-700"
                                onClick={() => handleUpdateStatus(order.id, "InPreparation")}
                              >
                                Prep
                              </Button>
                            )}
                            {order.status === "InPreparation" && (
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 px-2 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
                                onClick={() => handleUpdateStatus(order.id, "Delivered")}
                              >
                                Deliver
                              </Button>
                            )}
                            {order.status !== "Delivered" && order.status !== "Cancelled" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-1.5 text-[11px] text-rose-500 hover:text-rose-600"
                                onClick={() => handleUpdateStatus(order.id, "Cancelled")}
                              >
                                Cancel
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              title="Edit Order"
                              onClick={() => openOrderModal(order)}
                            >
                              <Edit className="size-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-rose-500 hover:text-rose-600"
                              title="Delete Order"
                              onClick={() => setDeleteOrderConfirmId(order.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MENU CATALOG & F&B */}
      {activeTab === "menu" && (
        <div className="space-y-4">
          {/* Main Category Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Tabs
              value={selectedCategory}
              onValueChange={(val) => {
                setSelectedCategory(val);
                setSelectedSubCategory("All");
              }}
              className="gap-0"
            >
              <TabsList className="h-auto w-auto justify-start bg-transparent p-0 gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {CATEGORIES.map((cat) => (
                  <TabsTrigger
                    key={cat}
                    value={cat}
                    className="flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary dark:data-active:bg-primary data-active:text-primary-foreground dark:data-active:text-primary-foreground data-active:shadow-sm"
                  >
                    {cat}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="w-full sm:w-64">
              <Input
                placeholder="Search food or subcategory..."
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* SubCategory Filter Tabs (when a specific category is chosen) */}
          {selectedCategory !== "All" && SUBCATEGORIES[selectedCategory] && (
            <Tabs
              value={selectedSubCategory}
              onValueChange={setSelectedSubCategory}
              className="gap-0 border-b border-border/60 pb-1"
            >
              <TabsList className="h-auto w-auto justify-start bg-transparent p-0 gap-1.5 overflow-x-auto">
                <span className="text-[11px] font-semibold text-muted-foreground mr-1 flex items-center gap-1 shrink-0">
                  <Tag className="size-3" /> Subcategory:
                </span>
                <TabsTrigger
                  value="All"
                  className="flex-none px-2.5 py-1 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground data-active:bg-secondary dark:data-active:bg-secondary data-active:text-secondary-foreground dark:data-active:text-secondary-foreground data-active:font-bold"
                >
                  All
                </TabsTrigger>
                {SUBCATEGORIES[selectedCategory].map((sub) => (
                  <TabsTrigger
                    key={sub}
                    value={sub}
                    className="flex-none px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap text-muted-foreground hover:text-foreground data-active:bg-secondary dark:data-active:bg-secondary data-active:text-secondary-foreground dark:data-active:text-secondary-foreground data-active:font-bold"
                  >
                    {sub}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {foodsLoading ? (
              <div className="col-span-full py-16 text-center text-muted-foreground text-sm">
                <Loader2 className="size-7 animate-spin mx-auto mb-2 text-primary" />
                Loading food catalog...
              </div>
            ) : filteredFoods.length === 0 ? (
              <div className="col-span-full py-16 text-center text-muted-foreground text-sm border border-dashed rounded-2xl">
                No food items found matching your filters.
              </div>
            ) : (
              filteredFoods.map((food) => (
                <div
                  key={food.id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative size-16 rounded-xl overflow-hidden bg-muted shrink-0">
                      <Image
                        src={
                          food.imageUrl ||
                          "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80"
                        }
                        alt={food.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-foreground text-sm truncate">{food.name}</h4>
                        <span className="font-extrabold text-primary text-sm whitespace-nowrap">
                          ৳{food.price.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                        {food.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                          {food.category}
                        </span>
                        {food.subCategory && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-primary/10 text-primary">
                            {food.subCategory}
                          </span>
                        )}
                        {food.isVegetarian && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center gap-0.5">
                            <Leaf className="size-2.5" /> Veg
                          </span>
                        )}
                        {food.isSpicy && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 flex items-center gap-0.5">
                            <Flame className="size-2.5" /> Spicy
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ml-auto ${
                            food.isAvailable
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-rose-500/10 text-rose-600"
                          }`}
                        >
                          {food.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="size-3" /> ~{food.preparationTimeMinutes} mins
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        title="Edit Dish"
                        onClick={() => openFoodModal(food)}
                      >
                        <Edit className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600"
                        title="Delete Dish"
                        onClick={() => setDeleteConfirmId(food.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* FOOD MODAL (CREATE / EDIT) */}
      <Dialog
        open={foodModalOpen}
        onOpenChange={(open) => {
          if (!open && submittingFood) return;
          setFoodModalOpen(open);
        }}
      >
        <DialogContent className="w-full max-w-lg sm:max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto gap-0">
          <DialogHeader className="border-b border-border pb-3 mb-4 pr-8">
            <DialogTitle className="font-bold text-foreground text-base flex items-center gap-2">
              <ChefHat className="size-5 text-primary" />
              {editingFood ? "Edit Menu Dish" : "Create New Menu Dish"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Create or update menu dish details, pricing, and dietary flags.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveFood} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1">Dish Name *</label>
              <Input
                required
                {...foodForm.register("name")}
                placeholder="e.g. Bogura Special Sweet Curd (Mishti Doi)"
                className="h-9 text-xs md:text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground block mb-1">Category *</label>
                <Controller
                  control={foodForm.control}
                  name="category"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(newCat) => {
                        field.onChange(newCat);
                        foodForm.setValue("subCategory", SUBCATEGORIES[newCat]?.[0] || "");
                      }}
                      options={[
                        { value: "Breakfast", label: "Breakfast" },
                        { value: "Main Courses", label: "Main Courses" },
                        { value: "Snacks", label: "Snacks" },
                        { value: "Curd & Dairy", label: "Curd & Dairy" },
                        { value: "Desserts", label: "Desserts" },
                        { value: "Beverages", label: "Beverages" },
                      ]}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    />
                  )}
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">SubCategory</label>
                <Input
                  {...foodForm.register("subCategory")}
                  placeholder="e.g. Traditional Sweet Curd"
                  list="subcategory-suggestions"
                  className="h-9 text-xs md:text-xs"
                />
                <datalist id="subcategory-suggestions">
                  {SUBCATEGORIES[watchedFoodCategory]?.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground block mb-1">Price (BDT ৳) *</label>
                <Input
                  type="number"
                  required
                  min="1"
                  {...foodForm.register("price")}
                  className="h-9 text-xs md:text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Preparation Time (Mins)</label>
                <Input
                  type="number"
                  min="1"
                  max="180"
                  {...foodForm.register("prepTime")}
                  className="h-9 text-xs md:text-xs"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Image URL</label>
              <Input
                {...foodForm.register("imageUrl")}
                placeholder="https://images.unsplash.com/photo-..."
                className="h-9 text-xs md:text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Description</label>
              <Textarea
                rows={3}
                {...foodForm.register("description")}
                placeholder="Artisanal ingredients, culinary notes, presentation..."
                className="w-full rounded-md border border-input bg-background p-2 text-xs md:text-xs"
              />
            </div>

            <div className="flex items-center gap-6 pt-1 border-t border-border">
              <div className="flex items-center gap-2">
                <Controller
                  control={foodForm.control}
                  name="isVegetarian"
                  render={({ field }) => (
                    <Checkbox
                      id="food-veg"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  )}
                />
                <label htmlFor="food-veg" className="font-medium text-foreground flex items-center gap-1 cursor-pointer">
                  <Leaf className="size-3 text-emerald-600" /> Vegetarian
                </label>
              </div>

              <div className="flex items-center gap-2">
                <Controller
                  control={foodForm.control}
                  name="isSpicy"
                  render={({ field }) => (
                    <Checkbox
                      id="food-spicy"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  )}
                />
                <label htmlFor="food-spicy" className="font-medium text-foreground flex items-center gap-1 cursor-pointer">
                  <Flame className="size-3 text-rose-600" /> Spicy
                </label>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <Controller
                  control={foodForm.control}
                  name="isAvailable"
                  render={({ field }) => (
                    <Checkbox
                      id="food-available"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  )}
                />
                <label htmlFor="food-available" className="font-medium text-foreground cursor-pointer">
                  Available to Order
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFoodModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submittingFood}
                className="bg-primary text-primary-foreground font-semibold"
              >
                {submittingFood ? "Saving..." : editingFood ? "Update Dish" : "Create Dish"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ORDER CREATE / EDIT MODAL (PMS) */}
      <Dialog
        open={orderModalOpen}
        onOpenChange={(open) => {
          if (!open && submittingOrder) return;
          setOrderModalOpen(open);
        }}
      >
        <DialogContent className="w-full max-w-lg sm:max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto gap-0">
          <DialogHeader className="border-b border-border pb-3 mb-4 pr-8">
            <DialogTitle className="font-bold text-foreground text-base flex items-center gap-2">
              <ShoppingBag className="size-5 text-primary" />
              {editingOrder ? `Edit Order #${editingOrder.orderNumber}` : "Create In-Room Dining Order"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Create or edit in-room dining order items, billing method, and status.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveOrder} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground block mb-1">Destination / Room *</label>
                <Input
                  required
                  {...orderForm.register("destination")}
                  placeholder="e.g. Room 302 or Poolside"
                  className="h-9 text-xs md:text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Order Category *</label>
                <Controller
                  control={orderForm.control}
                  name="orderCategory"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        if (val === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "RoomCharge");
                        } else if (orderForm.getValues("paymentStatus") === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "PendingPayment");
                        }
                      }}
                      options={[
                        { value: "InRoomDining", label: "InRoomDining" },
                        { value: "Restaurant", label: "Restaurant" },
                        { value: "Snacks & Refreshment", label: "Snacks & Refreshment" },
                        { value: "Beverages & Bar", label: "Beverages & Bar" },
                        { value: "VIP Amenities", label: "VIP Amenities" },
                      ]}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    />
                  )}
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Items Summary *</label>
              <Textarea
                required
                rows={3}
                {...orderForm.register("itemsSummary")}
                placeholder="e.g. 2x Wagyu Ribeye, 1x Bogura Sweet Curd, 1x Fresh Orange Juice"
                className="w-full rounded-md border border-input bg-background p-2 text-xs md:text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground block mb-1">Total Amount (BDT ৳) *</label>
                <Input
                  type="number"
                  required
                  min="1"
                  {...orderForm.register("total")}
                  className="h-9 text-xs md:text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Payment Method</label>
                <Controller
                  control={orderForm.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        if (val === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "RoomCharge");
                        } else if (orderForm.getValues("paymentStatus") === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "PendingPayment");
                        }
                      }}
                      options={[
                        { value: "RoomCharge", label: "Room Charge (Pay at Checkout)" },
                        { value: "Cash", label: "Cash at Delivery" },
                        { value: "Card", label: "POS Card at Delivery" },
                        { value: "SSLCommerz", label: "SSLCommerz Online" },
                      ]}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    />
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground block mb-1">Order Status</label>
                <Controller
                  control={orderForm.control}
                  name="status"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        if (val === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "RoomCharge");
                        } else if (orderForm.getValues("paymentStatus") === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "PendingPayment");
                        }
                      }}
                      options={[
                        { value: "Pending", label: "Pending Kitchen" },
                        { value: "InPreparation", label: "In Preparation" },
                        { value: "Delivered", label: "Delivered to Room" },
                        { value: "Cancelled", label: "Cancelled" },
                      ]}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    />
                  )}
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Payment Status</label>
                <Controller
                  control={orderForm.control}
                  name="paymentStatus"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        if (val === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "RoomCharge");
                        } else if (orderForm.getValues("paymentStatus") === "RoomCharge") {
                          orderForm.setValue("paymentStatus", "PendingPayment");
                        }
                      }}
                      options={[
                        { value: "RoomCharge", label: "RoomCharge (Folio)" },
                        { value: "PendingPayment", label: "PendingPayment (Pay at Door)" },
                        { value: "Paid", label: "Paid (Settled)" },
                      ]}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    />
                  )}
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Guest Name (Optional)</label>
              <Input
                {...orderForm.register("guestName")}
                placeholder="e.g. John Doe"
                className="h-9 text-xs md:text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOrderModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submittingOrder}
                className="bg-primary text-primary-foreground font-semibold"
              >
                {submittingOrder ? "Saving..." : editingOrder ? "Update Order" : "Create Order"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE ORDER CONFIRM MODAL */}
      <Dialog
        open={Boolean(deleteOrderConfirmId)}
        onOpenChange={(open) => {
          if (!open && !deletingOrder) setDeleteOrderConfirmId(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-sm sm:max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl text-xs space-y-3 gap-0"
        >
          <DialogTitle className="text-sm font-bold text-foreground">Delete Order?</DialogTitle>
          <DialogDescription className="text-muted-foreground text-xs">
            Are you sure you want to permanently delete this order from the system?
          </DialogDescription>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteOrderConfirmId(null)}
              disabled={deletingOrder}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => deleteOrderConfirmId && handleDeleteOrder(deleteOrderConfirmId)}
              disabled={deletingOrder}
            >
              {deletingOrder ? "Deleting..." : "Delete Order"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* DELETE FOOD CONFIRM MODAL */}
      <Dialog
        open={Boolean(deleteConfirmId)}
        onOpenChange={(open) => {
          if (!open && !deletingFood) setDeleteConfirmId(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-sm sm:max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl text-xs space-y-3 gap-0"
        >
          <DialogTitle className="text-sm font-bold text-foreground">Delete Food Item?</DialogTitle>
          <DialogDescription className="text-muted-foreground text-xs">
            Are you sure you want to permanently delete this item from the kitchen catalog?
          </DialogDescription>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmId(null)}
              disabled={deletingFood}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => deleteConfirmId && handleDeleteFood(deleteConfirmId)}
              disabled={deletingFood}
            >
              {deletingFood ? "Deleting..." : "Delete Dish"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
