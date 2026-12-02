"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Bell,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { PublicPageHeader } from "@/components/shared/public-page-header";
import { useAuth } from "@/providers/AuthContext";
import {
  checkActiveInHouseStay,
  DEFAULT_HOTEL_INFO,
  formatTime12Hour,
  getPublicAmenities,
  getPublicFoodCategories,
  getPublicRoomTypes,
  safeLoad,
  type PublicAmenity,
  type PublicFoodCategoryGroup,
  type PublicRoomType,
} from "@/lib/public-hotel-api";
import { getActiveOffers, getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";

export default function HotelServicesPage() {
  const { isAuthenticated } = useAuth();
  const [stayStatus, setStayStatus] = useState(false);
  const isCheckedInToday = isAuthenticated && stayStatus;
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [amenities, setAmenities] = useState<PublicAmenity[]>([]);
  const [foodCategories, setFoodCategories] = useState<PublicFoodCategoryGroup[]>([]);
  const [roomTypes, setRoomTypes] = useState<PublicRoomType[]>([]);
  const [activeOffersCount, setActiveOffersCount] = useState(0);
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
      const [info, amenityList, foodCats, types, offers] = await Promise.all([
        safeLoad(() => getHotelInfo(), DEFAULT_HOTEL_INFO),
        safeLoad(() => getPublicAmenities(), []),
        safeLoad(() => getPublicFoodCategories(), []),
        safeLoad(() => getPublicRoomTypes(), []),
        safeLoad(() => getActiveOffers(), []),
      ]);

      if (!active) return;
      setHotelInfo(info);
      setAmenities(amenityList);
      setFoodCategories(foodCats);
      setRoomTypes(types);
      setActiveOffersCount(offers.length);
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const servicePillars = [
    {
      icon: Bell,
      title: "24/7 Front Desk & Concierge",
      description: `Express arrival assistance starting at ${formatTime12Hour(
        hotelInfo.checkInTime
      )}, local transport coordination around ${hotelInfo.address}, and dedicated phone support at ${hotelInfo.phone}.`,
      ctaLabel: "Contact Concierge",
      ctaHref: "/contact",
    },
    {
      icon: UtensilsCrossed,
      title: "In-Room Dining & Culinary Service",
      description: `Freshly prepared dishes across ${
        foodCategories.length > 0 ? `${foodCategories.length} curated kitchen menus` : "multiple cuisines"
      } with digital ordering right from your room stay folio or direct cash settlement.`,
      ctaLabel: "View Dining Menu",
      ctaHref: "/dining",
    },
    {
      icon: BedDouble,
      title: "Housekeeping & Stay Comfort",
      description: `Scheduled daily room preparation, express linen refreshes, and dedicated maintenance support across ${
        roomTypes.length > 0 ? `${roomTypes.length} suite categories` : "every guest room"
      }.`,
      ctaLabel: "Browse Suites",
      ctaHref: "/rooms",
    },
    {
      icon: CreditCard,
      title: "Flexible Online & Desk Billing",
      description: `Transparent ${hotelInfo.currency} pricing supporting instant SSLCommerz checkout (Cards, bKash, Nagad, Net Banking) or Pay-at-Hotel with downloadable invoices in your guest portal.`,
      ctaLabel: "Manage My Bookings",
      ctaHref: "/bookings",
    },
    {
      icon: Gift,
      title: "Seasonal Packages & Events",
      description: `${
        activeOffersCount > 0
          ? `${activeOffersCount} active seasonal stay offers currently live`
          : "Tailored corporate conferences, private galas, and weekend retreat packages"
      } with automatic rate reductions applied at booking.`,
      ctaLabel: activeOffersCount > 0 ? "Explore Active Offers" : "Plan an Event",
      ctaHref: activeOffersCount > 0 ? "/offers" : "/contact",
    },
    {
      icon: ShieldCheck,
      title: "Safe & Verified Guest Access",
      description:
        "Government ID verification on arrival, 24-hour monitored property grounds, encrypted payment gateway security, and real-time booking status updates.",
      ctaLabel: "Read Guest Terms",
      ctaHref: "/terms",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      <PublicPageHeader
        badgeIcon={<Sparkles className="size-3.5" />}
        badgeText="Hospitality & Amenities"
        title={`Services Tailored for Every Stay at ${hotelInfo.hotelName}`}
        subtitle="From pre-arrival requests and digital room dining to round-the-clock desk hospitality, discover everything included during your visit."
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
                href="/dining"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
              >
                Explore Dining Menu
                <ArrowRight className="size-3.5" />
              </Link>
            )}
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              Request Custom Arrangements
            </Link>
          </>
        }
      />

      {/* Core Hospitality Services Grid */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {servicePillars.map((service) => {
            const Icon = service.icon;
            return (
              <article
                key={service.title}
                className="flex flex-col justify-between rounded-3xl border border-border bg-card p-7 shadow-xs transition hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="size-6" />
                  </div>
                  <h2 className="mt-5 font-serif text-2xl font-bold text-foreground">
                    {service.title}
                  </h2>
                  <p className="mt-3 text-xs leading-6 text-muted-foreground">
                    {service.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border/60">
                  <Link
                    href={service.ctaHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    {service.ctaLabel}
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Live Room Amenities Inventory */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Verified Property Facilities
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold">
                Room & Suite Amenities
              </h2>
              <p className="mt-2 text-xs text-muted-foreground max-w-xl">
                Every amenity listed below is configured across our live room catalog. Filter rooms directly by feature when choosing your suite.
              </p>
            </div>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90 shrink-0"
            >
              Filter Rooms by Amenity
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
                <div key={idx} className="h-11 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : amenities.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Complimentary Wi-Fi, climate control, and private bath essentials come standard in all rooms.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {amenities.map((amenity) => (
                <div
                  key={amenity.id}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-4 py-3 text-xs font-medium text-foreground"
                >
                  <CheckCircle2 className="size-4 text-primary shrink-0" />
                  <span className="truncate">{amenity.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Check-in Schedule & Events CTA */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-16">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-border bg-muted/40 p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Clock className="size-4" />
              Arrival & Departure Desk
            </div>
            <h3 className="font-serif text-2xl font-bold">Standard Stay Hours</h3>
            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                • <strong>Check-In:</strong> From {formatTime12Hour(hotelInfo.checkInTime)} (early arrival subject to availability)
              </p>
              <p>
                • <strong>Check-Out:</strong> Until {formatTime12Hour(hotelInfo.checkOutTime)} (late check-out coordinated with Front Desk)
              </p>
              <p>
                • <strong>Direct Concierge Desk:</strong> {hotelInfo.phone} · {hotelInfo.email}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-primary p-8 text-primary-foreground flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground/80">
                <Building2 className="size-4" />
                Corporate & Private Events
              </div>
              <h3 className="mt-2 font-serif text-2xl font-bold">
                Planning a Gathering or Group Booking?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-primary-foreground/80">
                Our events and catering desk handles tailored banquets, executive stays, and multi-room reservations.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-xs font-semibold text-foreground hover:bg-background/90"
              >
                <CalendarCheck className="size-3.5" />
                Inquire with Events Team
              </Link>
              <Link
                href="/faq"
                className="inline-flex items-center gap-2 rounded-xl border border-primary-foreground/30 px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary-foreground/10"
              >
                View Guest FAQs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
