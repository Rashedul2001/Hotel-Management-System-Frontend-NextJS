"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UtensilsCrossed,
  Clock,
  Flame,
  Leaf,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Building,
  Sparkles,
  ArrowRight,
  Loader2,
  X,
  History,
} from "lucide-react";
import { useAuth } from "@/providers/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatBdTime } from "@/lib/date-utils";
import { formatCurrency } from "@/lib/utils";
import { checkActiveInHouseStay, DEFAULT_HOTEL_INFO, safeLoad } from "@/lib/public-hotel-api";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { successToast, errorToast } from "@/components/ui/toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";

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
}

interface ActiveStay {
  isInHotel: boolean;
  bookingId?: string;
  roomNumber?: string;
  roomName?: string;
  checkIn?: string;
  checkOut?: string;
  guestName?: string;
}

interface CartItem {
  food: FoodItem;
  quantity: number;
  specialInstructions?: string;
}

interface OrderHistoryItem {
  id: string;
  orderNumber: string;
  destination: string;
  itemsSummary: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  orderTime: string;
  deliveredAt?: string;
}

const CATEGORIES = ["All", "Breakfast", "Main Courses", "Snacks", "Curd & Dairy", "Desserts", "Beverages"];

export default function InRoomDiningPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [activeStay, setActiveStay] = useState<ActiveStay | null>(null);
  const [stayChecking, setStayChecking] = useState(true);
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const {
    control: orderControl,
    handleSubmit: handleOrderSubmit,
    reset: resetOrderForm,
    watch: watchOrder,
    formState: { isSubmitting },
  } = useForm<{
    paymentMethod: "RoomCharge" | "PayInRoom";
    orderNotes: string;
  }>({
    defaultValues: {
      paymentMethod: "RoomCharge",
      orderNotes: "",
    },
  });
  const selectedPaymentMethod = watchOrder("paymentMethod");

  const [orders, setOrders] = useState<OrderHistoryItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [showOrderHistory, setShowOrderHistory] = useState(false);

  // 1. Verify active checked-in stay covering today + load hotel info
  useEffect(() => {
    let isMounted = true;
    void safeLoad(() => getHotelInfo(), DEFAULT_HOTEL_INFO).then((info) => {
      if (isMounted) setHotelInfo(info);
    });
    if (!authLoading && isAuthenticated) {
      setStayChecking(true);
      void checkActiveInHouseStay()
        .then((data) => {
          if (isMounted) {
            setActiveStay(data);
            setStayChecking(false);
          }
        })
        .catch(() => {
          if (isMounted) setStayChecking(false);
        });
    } else if (!authLoading && !isAuthenticated) {
      setActiveStay(null);
      setStayChecking(false);
    }
    return () => {
      isMounted = false;
    };
  }, [authLoading, isAuthenticated]);

  // 2. Load food menu
  useEffect(() => {
    let isMounted = true;
    setFoodsLoading(true);
    apiFetch("/api/food?includeUnavailable=true")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: FoodItem[]) => {
        if (isMounted) {
          setFoods(data);
          setFoodsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setFoodsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // 3. Load user orders
  const loadOrders = async () => {
    if (!isAuthenticated) return;
    setOrdersLoading(true);
    try {
      const res = await apiFetch("/api/food/orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch {
      // ignore
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadOrders();
    }
  }, [isAuthenticated]);

  // Filter foods
  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      const matchesCategory =
        selectedCategory === "All" || f.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [foods, selectedCategory, searchQuery]);

  // Cart operations
  const addToCart = (food: FoodItem) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.food.id === food.id);
      if (existing) {
        return prev.map((item) =>
          item.food.id === food.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { food, quantity: 1 }];
    });
    successToast("Added to order", `${food.name} added to your in-room order.`);
  };

  const updateQuantity = (foodId: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.food.id === foodId) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null);
    });
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.food.price * item.quantity, 0);
  }, [cart]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // Submit order
  const handlePlaceOrder = async (values: {
    paymentMethod: "RoomCharge" | "PayInRoom";
    orderNotes: string;
  }) => {
    if (cart.length === 0) {
      errorToast("Order empty", "Please select dishes to order.");
      return;
    }
    if (!activeStay?.isInHotel) {
      errorToast("Order unavailable", "In-room dining is only available for guests currently checked in.");
      return;
    }

    try {
      const payload = {
        items: cart.map((c) => ({
          foodId: c.food.id,
          quantity: c.quantity,
          specialInstructions: c.specialInstructions || undefined,
        })),
        paymentMethod: values.paymentMethod,
        notes: values.orderNotes.trim() || undefined,
      };

      const res = await apiFetch("/api/food/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to place in-room order.");
      }

      successToast(
        "Order Confirmed!",
        `Order #${data.orderNumber} placed for Room ${activeStay.roomNumber}. Delivery in 25-30 minutes.`
      );
      setCart([]);
      resetOrderForm();
      setCartOpen(false);
      loadOrders();
      setShowOrderHistory(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to place order.";
      errorToast("Order failed", msg);
    }
  };

  // State: Loading stay check
  if (stayChecking || authLoading) {
    return (
      <main className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="size-10 animate-spin text-primary mb-3" />
        <h2 className="text-lg font-semibold text-foreground">Checking hotel stay privileges...</h2>
        <p className="text-sm text-muted-foreground mt-1">Connecting to front desk records.</p>
      </main>
    );
  }

  // State: Not authenticated or not in hotel
  if (!isAuthenticated || !activeStay?.isInHotel) {
    return (
      <main className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center max-w-xl mx-auto">
        <div className="size-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
          <UtensilsCrossed className="size-8" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">In-Room Dining Service</h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          Our 24/7 gourmet in-room culinary service is exclusively available for guests who have a current reservation covering today and are checked in at {hotelInfo.hotelName}.
        </p>
        <div className="mt-6 p-4 rounded-xl border border-border bg-card text-left space-y-2 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
            <Building className="size-4 text-primary" />
            Eligibility Requirements:
          </p>
          <p>1. Your reservation dates must cover today&apos;s date.</p>
          <p>2. Your booking status must be checked in by our Front Desk team.</p>
          <p>3. Once checked in, this menu unlocks automatically with direct room delivery and folio billing.</p>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dining"
            className="px-5 py-2.5 rounded-xl border border-border bg-secondary text-secondary-foreground font-semibold text-sm hover:bg-secondary/80 transition"
          >
            Browse Public Dining Menu
          </Link>
          <Link
            href="/bookings"
            className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition"
          >
            View My Bookings
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Top Banner: Active In-House Stay Greeting */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent p-6 sm:p-8 mb-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 mb-2">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              Verified In-House Guest · Room {activeStay.roomNumber}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              In-Room Dining & Culinary Service
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl">
              Freshly prepared artisanal dishes and beverages delivered directly to Room {activeStay.roomNumber} ({activeStay.roomName}). Charge to your room folio or pay upon delivery.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowOrderHistory((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition"
            >
              <History className="size-4" />
              My Orders ({orders.length})
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 shadow-md transition"
            >
              <ShoppingBag className="size-4" />
              View Cart
              {cartCount > 0 && (
                <span className="size-5 rounded-full bg-amber-400 text-slate-900 font-extrabold flex items-center justify-center text-[10px]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Orders Tracker Panel if toggled or if orders exist */}
      {showOrderHistory && (
        <section className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-xs animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-center justify-between mb-4 border-b border-border pb-3">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <History className="size-4 text-primary" />
              Your Room Service Orders
            </h2>
            <button
              type="button"
              onClick={() => setShowOrderHistory(false)}
              className="text-muted-foreground hover:text-foreground text-xs"
            >
              Close
            </button>
          </div>

          {ordersLoading ? (
            <div className="py-6 text-center text-muted-foreground text-xs">Loading orders...</div>
          ) : orders.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              You haven&apos;t placed any in-room dining orders for this stay yet.
            </p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground font-mono">{o.orderNumber}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="font-medium text-foreground">{o.destination}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          o.status === "Delivered"
                            ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                            : o.status === "InPreparation"
                            ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                            : "bg-sky-500/10 text-sky-600 border border-sky-500/20"
                        }`}
                      >
                        {o.status === "InPreparation"
                          ? "Chef Preparing"
                          : o.status === "Pending"
                          ? "Order Received"
                          : o.status}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{o.itemsSummary}</p>
                    <time className="text-[10px] text-muted-foreground block">
                      Placed at: {formatBdTime(o.orderTime)}
                    </time>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0">
                    <strong className="text-sm font-bold text-foreground">
                      ৳{o.totalAmount.toLocaleString()}
                    </strong>
                    <span className="text-[10px] text-muted-foreground">
                      {o.paymentStatus === "RoomCharge"
                        ? "Charged to Room Folio"
                        : o.paymentStatus === "Paid"
                        ? "Paid in Full"
                        : "Pay at Door"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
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
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes, drinks..."
            className="w-full h-10 px-3.5 rounded-xl border border-border bg-card text-foreground text-xs md:text-xs focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </div>
      </div>

      {/* Food Items Grid */}
      {foodsLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Preparing kitchen menu...</p>
        </div>
      ) : filteredFoods.length === 0 ? (
        <div className="py-16 text-center border border-border rounded-2xl bg-card p-6">
          <UtensilsCrossed className="size-10 mx-auto text-muted-foreground/40 mb-2" />
          <h3 className="font-semibold text-foreground text-base">No dishes found</h3>
          <p className="text-xs text-muted-foreground mt-1">Try selecting a different category or clearing your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFoods.map((food) => {
            const inCart = cart.find((item) => item.food.id === food.id);

            return (
              <article
                key={food.id}
                className={`group flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-xs hover:shadow-md transition duration-200 ${!food.isAvailable ? "opacity-75" : ""}`}
              >
                <div className="relative aspect-16/10 w-full overflow-hidden bg-muted">
                  <Image
                    src={food.imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"}
                    alt={food.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/60 text-white backdrop-blur-xs">
                      {food.category}
                    </span>
                    {food.isVegetarian && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-600/90 text-white backdrop-blur-xs flex items-center gap-1">
                        <Leaf className="size-3" /> Veg
                      </span>
                    )}
                    {food.isSpicy && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-600/90 text-white backdrop-blur-xs flex items-center gap-1">
                        <Flame className="size-3" /> Spicy
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-black/70 text-white backdrop-blur-xs flex items-center gap-1">
                    <Clock className="size-3" />
                    {food.preparationTimeMinutes}m
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-foreground text-base group-hover:text-primary transition">
                      {food.name}
                    </h3>
                    <span className="font-extrabold text-primary text-base whitespace-nowrap">
                      ৳{food.price.toLocaleString()}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-muted-foreground line-clamp-2 leading-relaxed flex-1">
                    {food.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-3">
                    {inCart ? (
                      <div className="flex items-center gap-2 bg-muted px-2 py-1 rounded-xl w-full justify-between">
                        <button
                          type="button"
                          onClick={() => updateQuantity(food.id, -1)}
                          className="size-7 rounded-lg bg-background border border-border flex items-center justify-center text-foreground hover:bg-secondary transition"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="text-xs font-bold text-foreground font-mono">
                          {inCart.quantity} in order
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(food.id, 1)}
                          className="size-7 rounded-lg bg-background border border-border flex items-center justify-center text-foreground hover:bg-secondary transition"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(food)}
                        disabled={!food.isAvailable}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition disabled:opacity-50"
                      >
                        <Plus className="size-3.5" />
                        {food.isAvailable ? "Add to In-Room Order" : "Sold Out Today"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Cart Button for Mobile */}
      {cartCount > 0 && (
        <aside
          aria-label="Order summary pill"
          className="fixed bottom-6 right-6 z-40 lg:hidden"
        >
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-2.5 px-5 py-3 rounded-full bg-primary text-primary-foreground shadow-2xl font-bold text-sm"
          >
            <ShoppingBag className="size-5" />
            <span>Order ({cartCount})</span>
            <span className="ml-1 pl-2 border-l border-primary-foreground/30">
              ৳{cartTotal.toLocaleString()}
            </span>
          </button>
        </aside>
      )}

      {/* Cart Drawer / Slide-Over Sheet */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full max-w-md sm:max-w-md bg-card border-l border-border p-0 gap-0 flex flex-col"
        >
          <form
            onSubmit={handleOrderSubmit(handlePlaceOrder)}
            className="flex flex-col h-full min-h-0"
          >
            {/* Cart Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/20">
              <div>
                <SheetTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <ShoppingBag className="size-4 text-primary" />
                  Your In-Room Order
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                  Delivered to Room {activeStay.roomNumber} ({activeStay.roomName})
                </SheetDescription>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="size-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition"
                aria-label="Close order drawer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="size-12 mx-auto text-muted-foreground/30" />
                  <p className="text-sm font-semibold text-foreground">Your order is empty</p>
                  <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                    Select mouthwatering entrees, starters, and beverages from the kitchen menu to build your meal.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.food.id}
                        className="rounded-xl border border-border bg-background p-3.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-foreground truncate">{item.food.name}</h4>
                          <span className="text-muted-foreground">
                            ৳{item.food.price.toLocaleString()} each
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.food.id, -1)}
                            className="size-6 rounded-md bg-muted flex items-center justify-center hover:bg-secondary transition"
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="w-5 text-center font-bold font-mono">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.food.id, 1)}
                            className="size-6 rounded-md bg-muted flex items-center justify-center hover:bg-secondary transition"
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>

                        <strong className="text-foreground font-bold shrink-0">
                          ৳{(item.food.price * item.quantity).toLocaleString()}
                        </strong>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Location Confirmation */}
                  <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                      <Building className="size-3.5" />
                      Delivery Destination: Room {activeStay.roomNumber}
                    </div>
                    <p className="text-muted-foreground">
                      An attendant will deliver your freshly prepared meal to your hotel room door.
                    </p>
                  </div>

                  {/* Special Instructions */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Kitchen / Dietary Notes</label>
                    <Controller
                      name="orderNotes"
                      control={orderControl}
                      render={({ field }) => (
                        <Textarea
                          rows={2}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="e.g. Extra cutlery, no ice in beverages, dressing on the side..."
                          className="w-full rounded-xl border border-border bg-background p-2.5 text-xs md:text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 resize-none"
                        />
                      )}
                    />
                  </div>

                  {/* Payment Options */}
                  <div className="space-y-2 pt-2 border-t border-border">
                    <label className="text-xs font-semibold text-foreground block">
                      Select Payment Method
                    </label>

                    <Controller
                      name="paymentMethod"
                      control={orderControl}
                      render={({ field }) => (
                        <RadioGroup
                          value={field.value}
                          onValueChange={(val) =>
                            field.onChange(val as "RoomCharge" | "PayInRoom")
                          }
                          className="gap-2"
                        >
                          <label
                            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                              selectedPaymentMethod === "RoomCharge"
                                ? "border-primary bg-primary/5 ring-1 ring-primary"
                                : "border-border bg-background hover:bg-muted/30"
                            }`}
                          >
                            <RadioGroupItem value="RoomCharge" className="mt-0.5" />
                            <div className="text-xs">
                              <strong className="font-semibold text-foreground block">
                                Charge to Room Folio
                              </strong>
                              <span className="text-muted-foreground text-[11px]">
                                Billed directly to your room account. Pay during check-out.
                              </span>
                            </div>
                          </label>

                          <label
                            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                              selectedPaymentMethod === "PayInRoom"
                                ? "border-primary bg-primary/5 ring-1 ring-primary"
                                : "border-border bg-background hover:bg-muted/30"
                            }`}
                          >
                            <RadioGroupItem value="PayInRoom" className="mt-0.5" />
                            <div className="text-xs">
                              <strong className="font-semibold text-foreground block">
                                Pay in Room on Delivery
                              </strong>
                              <span className="text-muted-foreground text-[11px]">
                                Pay cash or credit card directly to room service server.
                              </span>
                            </div>
                          </label>
                        </RadioGroup>
                      )}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Cart Footer */}
            {cart.length > 0 && (
              <div className="border-t border-border p-6 bg-muted/20 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Subtotal</span>
                  <span className="text-foreground font-bold">৳{cartTotal.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Room Delivery Fee</span>
                  <span className="text-emerald-600 font-semibold text-xs">Complimentary</span>
                </div>
                <div className="flex items-center justify-between text-base border-t border-border pt-2 font-bold">
                  <span className="text-foreground">Total</span>
                  <span className="text-primary text-lg">৳{cartTotal.toLocaleString()}</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition disabled:opacity-50 shadow-md"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Sending Order to Kitchen...
                    </>
                  ) : (
                    <>
                      Confirm & Send Order to Room {activeStay.roomNumber}
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </form>
        </SheetContent>
      </Sheet>
    </main>
  );
}
