"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import {
  UtensilsCrossed,
  Plus,
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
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
  paymentStatus: string;
  orderTime: string;
  deliveredAt?: string;
  guestName?: string;
}

const CATEGORIES = ["All", "Breakfast", "Main Courses", "Snacks", "Desserts", "Beverages"];

export default function PMSRoomServicePage() {
  const [activeTab, setActiveTab] = useState<"orders" | "menu">("orders");

  // Orders State
  const [orders, setOrders] = useState<RoomServiceOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Food Menu State
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [foodSearch, setFoodSearch] = useState("");

  // Modal State for Food Form
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("Main Courses");
  const [formPrice, setFormPrice] = useState("1200");
  const [formImage, setFormImage] = useState("");
  const [formAvailable, setFormAvailable] = useState(true);
  const [formVeg, setFormVeg] = useState(false);
  const [formSpicy, setFormSpicy] = useState(false);
  const [formPrepTime, setFormPrepTime] = useState("20");
  const [submittingFood, setSubmittingFood] = useState(false);

  // Delete State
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

  // Update order status
  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await apiFetch(`/api/food/orders/${orderId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Status update failed.");
      toast.success(`Order status updated to ${newStatus}.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update order status.");
    }
  };

  // Open modal for Create or Edit
  const openFoodModal = (item?: FoodItem) => {
    if (item) {
      setEditingFood(item);
      setFormName(item.name);
      setFormDesc(item.description || "");
      setFormCategory(item.category);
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
    if (orderStatusFilter === "all") return orders;
    return orders.filter((o) => o.status.toLowerCase() === orderStatusFilter.toLowerCase());
  }, [orders, orderStatusFilter]);

  // Filtered foods
  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      const matchCat =
        selectedCategory === "All" || f.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchSearch =
        !foodSearch ||
        f.name.toLowerCase().includes(foodSearch.toLowerCase()) ||
        f.description?.toLowerCase().includes(foodSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [foods, selectedCategory, foodSearch]);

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
            Restaurant & Room Service Operations
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage live in-room dining orders, kitchen fulfillment status, and full food & beverage menu catalog.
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

          <Button
            size="sm"
            onClick={() => openFoodModal()}
            className="gap-2 bg-primary text-primary-foreground font-semibold"
          >
            <Plus className="size-4" />
            Add Menu Item
          </Button>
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
          Live Room Orders ({orders.length})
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
          {/* Order Status Filters */}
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

          <div className="rounded-2xl bg-card border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Order #</th>
                    <th className="px-4 py-3.5">Destination</th>
                    <th className="px-4 py-3.5">Items Summary</th>
                    <th className="px-4 py-3.5">Amount & Payment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Order Time</th>
                    <th className="px-5 py-3.5 text-right">Fulfillment Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ordersLoading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                        <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-primary" />
                        Loading room service orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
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
                        <td className="px-4 py-3.5 max-w-xs text-xs text-muted-foreground">
                          {order.itemsSummary}
                        </td>
                        <td className="px-4 py-3.5">
                          <strong className="text-foreground text-sm">
                            ৳{order.totalAmount.toLocaleString()}
                          </strong>
                          <span className="block text-[10px] text-muted-foreground">
                            {order.paymentStatus === "RoomCharge"
                              ? "Room Folio"
                              : order.paymentStatus === "Paid"
                              ? "Paid"
                              : "Pay at Door"}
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
                          {new Date(order.orderTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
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
                placeholder="Search food catalog..."
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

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
                        src={food.imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80"}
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
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                          {food.category}
                        </span>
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
                  placeholder="e.g. Truffle Tagliatelle Pasta"
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Main Courses">Main Courses</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Beverages">Beverages</option>
                  </select>
                </div>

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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Preparation Time (Minutes)</label>
                  <Input
                    type="number"
                    min="1"
                    max="180"
                    value={formPrepTime}
                    onChange={(e) => setFormPrepTime(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer pt-2">
                    <input
                      type="checkbox"
                      checked={formAvailable}
                      onChange={(e) => setFormAvailable(e.target.checked)}
                      className="rounded border-border size-4"
                    />
                    <span className="font-medium text-foreground">Available to Order</span>
                  </label>
                </div>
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

      {/* DELETE CONFIRM MODAL */}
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
