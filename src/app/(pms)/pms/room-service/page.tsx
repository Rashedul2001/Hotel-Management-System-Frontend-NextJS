"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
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
  Check,
  X,
  Loader2,
  CreditCard,
  DollarSign,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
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

export default function PMSRoomServicePage() {
  const [activeTab, setActiveTab] = useState<"orders" | "menu">("orders");

  // Orders State
  const [orders, setOrders] = useState<RoomServiceOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [orderCategoryFilter, setOrderCategoryFilter] = useState("All");

  // Order Create / Edit Modal State
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<RoomServiceOrder | null>(null);
  const [orderFormDestination, setOrderFormDestination] = useState("Room 101");
  const [orderFormItemsSummary, setOrderFormItemsSummary] = useState("");
  const [orderFormTotal, setOrderFormTotal] = useState("850");
  const [orderFormPaymentMethod, setOrderFormPaymentMethod] = useState("RoomCharge");
  const [orderFormOrderCategory, setOrderFormOrderCategory] = useState("InRoomDining");
  const [orderFormStatus, setOrderFormStatus] = useState("Pending");
  const [orderFormPaymentStatus, setOrderFormPaymentStatus] = useState("RoomCharge");
  const [orderFormGuestName, setOrderFormGuestName] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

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
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("Main Courses");
  const [formSubCategory, setFormSubCategory] = useState("");
  const [formPrice, setFormPrice] = useState("1200");
  const [formImage, setFormImage] = useState("");
  const [formAvailable, setFormAvailable] = useState(true);
  const [formVeg, setFormVeg] = useState(false);
  const [formSpicy, setFormSpicy] = useState(false);
  const [formPrepTime, setFormPrepTime] = useState("20");
  const [submittingFood, setSubmittingFood] = useState(false);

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
    loadOrders();
    loadFoods();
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
      setOrderFormDestination(item.destination);
      setOrderFormItemsSummary(item.itemsSummary);
      setOrderFormTotal(String(item.totalAmount));
      setOrderFormPaymentMethod(item.paymentMethod || "RoomCharge");
      setOrderFormOrderCategory(item.orderCategory || "InRoomDining");
      setOrderFormStatus(item.status);
      setOrderFormPaymentStatus(item.paymentStatus);
      setOrderFormGuestName(item.guestName || "");
    } else {
      setEditingOrder(null);
      setOrderFormDestination("Room 101");
      setOrderFormItemsSummary("");
      setOrderFormTotal("850");
      setOrderFormPaymentMethod("RoomCharge");
      setOrderFormOrderCategory("InRoomDining");
      setOrderFormStatus("Pending");
      setOrderFormPaymentStatus("RoomCharge");
      setOrderFormGuestName("");
    }
    setOrderModalOpen(true);
  };

  // Save Order (Create or Update)
  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderFormDestination.trim()) {
      toast.error("Destination or Room number is required.");
      return;
    }
    if (!orderFormItemsSummary.trim()) {
      toast.error("Items summary is required.");
      return;
    }
    const totalNum = parseFloat(orderFormTotal);
    if (isNaN(totalNum) || totalNum <= 0) {
      toast.error("Please enter a valid order amount.");
      return;
    }

    setSubmittingOrder(true);
    try {
      const payload = {
        destination: orderFormDestination.trim(),
        itemsSummary: orderFormItemsSummary.trim(),
        totalAmount: totalNum,
        paymentMethod: orderFormPaymentMethod,
        orderCategory: orderFormOrderCategory,
        status: orderFormStatus,
        paymentStatus: orderFormPaymentStatus,
        guestName: orderFormGuestName.trim() || undefined,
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
  };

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
      setFormName(item.name);
      setFormDesc(item.description || "");
      setFormCategory(item.category);
      setFormSubCategory(item.subCategory || "");
      setFormPrice(String(item.price));
      setFormImage(item.imageUrl || "");
      setFormAvailable(item.isAvailable);
      setFormVeg(item.isVegetarian);
      setFormSpicy(item.isSpicy);
      setFormPrepTime(String(item.preparationTimeMinutes || 20));
    } else {
      setEditingFood(null);
      setFormName("");
      setFormDesc("");
      setFormCategory("Main Courses");
      setFormSubCategory(SUBCATEGORIES["Main Courses"]?.[0] || "");
      setFormPrice("1200");
      setFormImage("");
      setFormAvailable(true);
      setFormVeg(false);
      setFormSpicy(false);
      setFormPrepTime("20");
    }
    setFoodModalOpen(true);
  };

  // Save Food item (POST or PUT)
  const handleSaveFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Dish name is required.");
      return;
    }
    const priceNum = parseFloat(formPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error("Please enter a valid price.");
      return;
    }

    setSubmittingFood(true);
    try {
      const payload = {
        name: formName.trim(),
        description: formDesc.trim(),
        category: formCategory.trim(),
        subCategory: formSubCategory.trim(),
        price: priceNum,
        imageUrl: formImage.trim(),
        isAvailable: formAvailable,
        isVegetarian: formVeg,
        isSpicy: formSpicy,
        preparationTimeMinutes: parseInt(formPrepTime) || 20,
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
        toast.success(`Dish '${formName}' updated.`);
      } else {
        const res = await apiFetch("/api/food", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not create item.");
        const created = await res.json();
        setFoods((prev) => [created, ...prev]);
        toast.success(`Dish '${formName}' added to menu.`);
      }
      setFoodModalOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save dish.");
    } finally {
      setSubmittingFood(false);
    }
  };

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
            The Restaurant & Room Service Operations
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage live in-room dining orders, kitchen fulfillment, delivery revenue, and menu catalog.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            activeTab === "orders"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <ShoppingBag className="size-4" />
          In-Room Dining Orders ({orders.length})
          {activeOrdersCount > 0 && (
            <span className="size-2 rounded-full bg-amber-400 animate-pulse ml-1" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("menu")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            activeTab === "menu"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          <ChefHat className="size-4" />
          Menu Catalog & F&B CRUD ({foods.length})
        </button>
      </div>

      {/* TAB 1: LIVE ORDERS */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Order Filters: Status and Category */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All Orders" },
                { id: "pending", label: "Pending Kitchen" },
                { id: "inpreparation", label: "In Preparation" },
                { id: "delivered", label: "Delivered to Room" },
                { id: "cancelled", label: "Cancelled" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    orderStatusFilter === f.id
                      ? "bg-secondary text-secondary-foreground font-bold border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground font-medium">Category:</span>
              <select
                value={orderCategoryFilter}
                onChange={(e) => setOrderCategoryFilter(e.target.value)}
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
              >
                {ORDER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-card border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Order #</th>
                    <th className="px-4 py-3.5">Destination</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Items Summary</th>
                    <th className="px-4 py-3.5">Amount & Payment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Order Time</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ordersLoading ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-muted-foreground">
                        <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-primary" />
                        Loading room service orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-muted-foreground">
                        <ShoppingBag className="size-10 mx-auto mb-2 opacity-30" />
                        No orders match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-muted/30 transition">
                        <td className="px-5 py-3.5 font-bold font-mono text-foreground">
                          {order.orderNumber}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-foreground">
                          <div className="flex items-center gap-1.5">
                            <Building className="size-3.5 text-primary" />
                            {order.destination}
                          </div>
                          {order.guestName && (
                            <span className="text-[11px] text-muted-foreground block mt-0.5">
                              {order.guestName}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                            {order.orderCategory || "InRoomDining"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 max-w-xs text-xs text-muted-foreground">
                          {order.itemsSummary}
                        </td>
                        <td className="px-4 py-3.5">
                          <strong className="text-foreground text-sm">
                            ৳{order.totalAmount.toLocaleString()}
                          </strong>
                          <span className="block text-[10px] font-medium text-muted-foreground">
                            {order.paymentStatus === "Paid" ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                Paid via {order.paymentMethod || "Cash/Card"}
                              </span>
                            ) : order.paymentStatus === "RoomCharge" ? (
                              "Room Folio (Pay at Checkout)"
                            ) : (
                              "Pay at Door (" + (order.paymentMethod || "Cash") + ")"
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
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
                        <td className="px-4 py-3.5 text-xs text-muted-foreground">
                          {new Date(order.orderTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {order.status === "Pending" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-amber-600 hover:text-amber-700"
                                onClick={() => handleUpdateStatus(order.id, "InPreparation")}
                              >
                                Start Prep
                              </Button>
                            )}
                            {order.status === "InPreparation" && (
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                onClick={() => handleUpdateStatus(order.id, "Delivered")}
                              >
                                Mark Delivered
                              </Button>
                            )}
                            {order.status !== "Delivered" && order.status !== "Cancelled" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-rose-500 hover:text-rose-600"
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

      {/* TAB 2: MENU CATALOG CRUD */}
      {activeTab === "menu" && (
        <div className="space-y-4">
          {/* Main Category Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setSelectedSubCategory("All");
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    selectedCategory === cat
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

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
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border/60">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1 flex items-center gap-1">
                <Tag className="size-3" /> Subcategory:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubCategory("All")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                  selectedSubCategory === "All"
                    ? "bg-secondary text-secondary-foreground font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All
              </button>
              {SUBCATEGORIES[selectedCategory].map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubCategory(sub)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition ${
                    selectedSubCategory === sub
                      ? "bg-secondary text-secondary-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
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
      {foodModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="fixed inset-0" onClick={() => setFoodModalOpen(false)} />

          <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                <ChefHat className="size-5 text-primary" />
                {editingFood ? "Edit Menu Dish" : "Create New Menu Dish"}
              </h3>
              <button
                type="button"
                onClick={() => setFoodModalOpen(false)}
                className="size-7 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFood} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-foreground block mb-1">Dish Name *</label>
                <Input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Bogura Special Sweet Curd (Mishti Doi)"
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setFormCategory(newCat);
                      setFormSubCategory(SUBCATEGORIES[newCat]?.[0] || "");
                    }}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Main Courses">Main Courses</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Curd & Dairy">Curd & Dairy</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Beverages">Beverages</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">SubCategory</label>
                  <Input
                    value={formSubCategory}
                    onChange={(e) => setFormSubCategory(e.target.value)}
                    placeholder="e.g. Traditional Sweet Curd"
                    list="subcategory-suggestions"
                    className="h-9 text-xs"
                  />
                  <datalist id="subcategory-suggestions">
                    {SUBCATEGORIES[formCategory]?.map((s) => (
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
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Preparation Time (Mins)</label>
                  <Input
                    type="number"
                    min="1"
                    max="180"
                    value={formPrepTime}
                    onChange={(e) => setFormPrepTime(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Image URL</label>
                <Input
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="h-9 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Artisanal ingredients, culinary notes, presentation..."
                  className="w-full rounded-md border border-input bg-background p-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex items-center gap-6 pt-1 border-t border-border">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formVeg}
                    onChange={(e) => setFormVeg(e.target.checked)}
                    className="rounded border-border size-4"
                  />
                  <span className="font-medium text-foreground flex items-center gap-1">
                    <Leaf className="size-3 text-emerald-600" /> Vegetarian
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formSpicy}
                    onChange={(e) => setFormSpicy(e.target.checked)}
                    className="rounded border-border size-4"
                  />
                  <span className="font-medium text-foreground flex items-center gap-1">
                    <Flame className="size-3 text-rose-600" /> Spicy
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer ml-auto">
                  <input
                    type="checkbox"
                    checked={formAvailable}
                    onChange={(e) => setFormAvailable(e.target.checked)}
                    className="rounded border-border size-4"
                  />
                  <span className="font-medium text-foreground">Available to Order</span>
                </label>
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
          </div>
        </div>
      )}

      {/* ORDER CREATE / EDIT MODAL (PMS) */}
      {orderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="fixed inset-0" onClick={() => setOrderModalOpen(false)} />

          <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                <ShoppingBag className="size-5 text-primary" />
                {editingOrder ? `Edit Order #${editingOrder.orderNumber}` : "Create In-Room Dining Order"}
              </h3>
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="size-7 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Destination / Room *</label>
                  <Input
                    required
                    value={orderFormDestination}
                    onChange={(e) => setOrderFormDestination(e.target.value)}
                    placeholder="e.g. Room 302 or Poolside"
                    className="h-9 text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Order Category *</label>
                  <select
                    value={orderFormOrderCategory}
                    onChange={(e) => setOrderFormOrderCategory(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="InRoomDining">InRoomDining</option>
                    <option value="Restaurant">Restaurant</option>
                    <option value="Snacks & Refreshment">Snacks & Refreshment</option>
                    <option value="Beverages & Bar">Beverages & Bar</option>
                    <option value="VIP Amenities">VIP Amenities</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Items Summary *</label>
                <textarea
                  required
                  rows={3}
                  value={orderFormItemsSummary}
                  onChange={(e) => setOrderFormItemsSummary(e.target.value)}
                  placeholder="e.g. 2x Wagyu Ribeye, 1x Bogura Sweet Curd, 1x Fresh Orange Juice"
                  className="w-full rounded-md border border-input bg-background p-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Total Amount (BDT ৳) *</label>
                  <Input
                    type="number"
                    required
                    min="1"
                    value={orderFormTotal}
                    onChange={(e) => setOrderFormTotal(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Payment Method</label>
                  <select
                    value={orderFormPaymentMethod}
                    onChange={(e) => setOrderFormPaymentMethod(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="RoomCharge">Room Charge (Pay at Checkout)</option>
                    <option value="Cash">Cash at Delivery</option>
                    <option value="Card">POS Card at Delivery</option>
                    <option value="SSLCommerz">SSLCommerz Online</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Order Status</label>
                  <select
                    value={orderFormStatus}
                    onChange={(e) => setOrderFormStatus(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="Pending">Pending Kitchen</option>
                    <option value="InPreparation">In Preparation</option>
                    <option value="Delivered">Delivered to Room</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Payment Status</label>
                  <select
                    value={orderFormPaymentStatus}
                    onChange={(e) => setOrderFormPaymentStatus(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="RoomCharge">RoomCharge (Folio)</option>
                    <option value="PendingPayment">PendingPayment (Pay at Door)</option>
                    <option value="Paid">Paid (Settled)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Guest Name (Optional)</label>
                <Input
                  value={orderFormGuestName}
                  onChange={(e) => setOrderFormGuestName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="h-9 text-xs"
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
          </div>
        </div>
      )}

      {/* DELETE ORDER CONFIRM MODAL */}
      {deleteOrderConfirmId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="fixed inset-0" onClick={() => setDeleteOrderConfirmId(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl z-10 text-xs space-y-3">
            <h4 className="text-sm font-bold text-foreground">Delete Order?</h4>
            <p className="text-muted-foreground">
              Are you sure you want to permanently delete this order from the system?
            </p>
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
                onClick={() => handleDeleteOrder(deleteOrderConfirmId)}
                disabled={deletingOrder}
              >
                {deletingOrder ? "Deleting..." : "Delete Order"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE FOOD CONFIRM MODAL */}
      {deleteConfirmId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="fixed inset-0" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl z-10 text-xs space-y-3">
            <h4 className="text-sm font-bold text-foreground">Delete Food Item?</h4>
            <p className="text-muted-foreground">
              Are you sure you want to permanently delete this item from the kitchen catalog?
            </p>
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
                onClick={() => handleDeleteFood(deleteConfirmId)}
                disabled={deletingFood}
              >
                {deletingFood ? "Deleting..." : "Delete Dish"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
