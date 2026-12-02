"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Flame,
  Leaf,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { PublicPageHeader } from "@/components/shared/public-page-header";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getGalleryImages, type GalleryImageItem } from "@/lib/gallery-api";
import { useAuth } from "@/providers/AuthContext";
import {
  checkActiveInHouseStay,
  DEFAULT_HOTEL_INFO,
  getPublicFoodCategories,
  getPublicFoodMenu,
  safeLoad,
  type PublicFoodCategoryGroup,
  type PublicFoodItem,
} from "@/lib/public-hotel-api";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { cn, formatCurrency } from "@/lib/utils";

const FALLBACK_FOOD_IMG =
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85";

export default function DiningShowcasePage() {
  const { isAuthenticated } = useAuth();
  const [stayStatus, setStayStatus] = useState(false);
  const isCheckedInToday = isAuthenticated && stayStatus;
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [menuItems, setMenuItems] = useState<PublicFoodItem[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<PublicFoodCategoryGroup[]>([]);
  const [diningPhotos, setDiningPhotos] = useState<GalleryImageItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "spicy">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      return;
    }
    void checkActiveInHouseStay().then((stay) => {
      if (active) setStayStatus(Boolean(stay.isInHotel));
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;

    async function load() {
      const [info, items, categories, gallery] = await Promise.all([
        safeLoad(() => getHotelInfo(), DEFAULT_HOTEL_INFO),
        safeLoad(() => getPublicFoodMenu(), []),
        safeLoad(() => getPublicFoodCategories(), []),
        safeLoad(() => getGalleryImages("Dining"), []),
      ]);

      if (!active) return;
      setHotelInfo(info);
      setMenuItems(items);
      setCategoryGroups(categories);
      setDiningPhotos(gallery.slice(0, 3));
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const categoryTabs = useMemo(() => {
    const names = new Set<string>(["All"]);
    categoryGroups.forEach((g) => {
      if (g.category) names.add(g.category);
    });
    menuItems.forEach((item) => {
      if (item.category) names.add(item.category);
    });
    return Array.from(names);
  }, [categoryGroups, menuItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesDiet =
        dietFilter === "all" ||
        (dietFilter === "veg" && item.isVegetarian) ||
        (dietFilter === "spicy" && item.isSpicy);
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.subCategory.toLowerCase().includes(q);
      return matchesCategory && matchesDiet && matchesQuery;
    });
  }, [menuItems, selectedCategory, dietFilter, searchQuery]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      <PublicPageHeader
        badgeIcon={<UtensilsCrossed className="size-3.5" />}
        badgeText={`Velora Kitchen · ${hotelInfo.hotelName}`}
        title="Seasonal Dining & In-Room Gastronomy"
        subtitle="Explore dishes freshly prepared in our hotel kitchen — crafted for relaxed dining or delivered warm to your suite anytime during your stay."
        actions={
          <>
            {isCheckedInToday ? (
              <Link
                href="/dining/in-room"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
              >
                Order In-Room Dining
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <Link
                href={isAuthenticated ? "/bookings" : "/rooms"}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
              >
                {isAuthenticated ? "Check My Stay Status" : "Book a Stay to Order"}
                <ArrowRight className="size-3.5" />
              </Link>
            )}
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              Events & Private Catering
            </Link>
          </>
        }
      />

      {/* Dining Gallery Showcase if available */}
      {diningPhotos.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-14">
          <div className="grid gap-5 md:grid-cols-3">
            {diningPhotos.map((photo) => (
              <div
                key={photo.id}
                className="relative aspect-[1.45] overflow-hidden rounded-3xl border border-border shadow-xs"
              >
                <Image
                  src={photo.imageUrl || photo.src}
                  alt={photo.title}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-sm font-semibold">{photo.title}</p>
                  {photo.description ? (
                    <p className="text-xs text-white/75 line-clamp-1 mt-0.5">{photo.description}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live Menu Explorer */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-16">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Live Kitchen Menu
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold">
              Curated Dishes & Beverages
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients..."
                className="h-9 w-full sm:w-64 rounded-xl border border-input bg-card pl-10 pr-3 py-2 text-xs md:text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>

            <Tabs
              value={dietFilter}
              onValueChange={(val) => setDietFilter(val as "all" | "veg" | "spicy")}
            >
              <TabsList className="h-auto rounded-xl border border-border bg-card p-1 text-xs">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "veg", label: "Vegetarian" },
                    { id: "spicy", label: "Spicy" },
                  ] as const
                ).map((opt) => (
                  <TabsTrigger
                    key={opt.id}
                    value={opt.id}
                    className="h-auto px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground"
                  >
                    {opt.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 py-5">
          {categoryTabs.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold border transition",
                selectedCategory === category
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Dishes Grid */}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 pt-2">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="rounded-3xl border border-border bg-card p-5 animate-pulse space-y-3"
              >
                <div className="aspect-[1.4] rounded-2xl bg-muted" />
                <div className="h-5 w-1/2 rounded bg-muted" />
                <div className="h-12 w-full rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card py-16 text-center px-6">
            <UtensilsCrossed className="size-10 mx-auto text-muted-foreground/40 mb-3" />
            <h3 className="text-base font-bold text-foreground">
              {menuItems.length === 0
                ? "Seasonal Menu Being Updated"
                : "No Dishes Match Your Filter"}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
              {menuItems.length === 0
                ? "Our culinary team is updating today's live specials. Checked-in guests can still access room service at the desk."
                : "Try selecting another category or clearing your search query."}
            </p>
            {menuItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setDietFilter("all");
                  setSearchQuery("");
                }}
                className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                Reset Menu Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 pt-2">
            {filteredItems.map((dish) => (
              <article
                key={dish.id}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card shadow-xs transition hover:border-primary/40 hover:shadow-lg"
              >
                <div>
                  <div className="relative aspect-[1.4] overflow-hidden">
                    <Image
                      src={dish.imageUrl || FALLBACK_FOOD_IMG}
                      alt={dish.name}
                      fill
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-black/65 backdrop-blur px-2.5 py-1 text-[10px] font-semibold text-white">
                        {dish.subCategory || dish.category}
                      </span>
                      {dish.isVegetarian && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[10px] font-semibold text-white">
                          <Leaf className="size-3" /> Veg
                        </span>
                      )}
                      {dish.isSpicy && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2.5 py-1 text-[10px] font-semibold text-white">
                          <Flame className="size-3" /> Spicy
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 right-3 rounded-xl bg-background/95 px-3 py-1 text-xs font-bold text-foreground shadow-sm">
                      {formatCurrency(dish.price)}
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-xl font-bold text-foreground">
                        {dish.name}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
                      {dish.description || "Prepared fresh to order by Hotel Velora chefs."}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock className="size-3.5 text-primary" />
                    Prep ~{dish.preparationTimeMinutes || 20} mins
                  </span>
                  {isCheckedInToday ? (
                    <Link
                      href="/dining/in-room"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      Order to Room
                      <ArrowRight className="size-3" />
                    </Link>
                  ) : (
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Checked-in guests only
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Stay Ordering CTA Banner */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
        <div className="rounded-3xl border border-border bg-primary p-8 sm:p-10 text-primary-foreground flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground/80">
              <Sparkles className="size-4" />
              Checked-In Convenience
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold">
              {isCheckedInToday ? "Ready to Order to Your Room?" : "Staying With Us Soon?"}
            </h3>
            <p className="text-xs sm:text-sm text-primary-foreground/80 leading-relaxed">
              {isCheckedInToday
                ? "Order straight to your room folio or settle on delivery via our digital In-Room Dining portal — tracked live from kitchen preparation to room delivery."
                : "In-Room Dining unlocks automatically once your reservation covers today's date and our Front Desk completes your check-in."}
            </p>
          </div>
          {isCheckedInToday ? (
            <Link
              href="/dining/in-room"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-background px-6 py-3 text-xs font-semibold text-foreground hover:bg-background/90"
            >
              Go to In-Room Dining
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <Link
              href={isAuthenticated ? "/bookings" : "/rooms"}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-background px-6 py-3 text-xs font-semibold text-foreground hover:bg-background/90"
            >
              {isAuthenticated ? "View My Bookings" : "Explore Rooms & Suites"}
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
