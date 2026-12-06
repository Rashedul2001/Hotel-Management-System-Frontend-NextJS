"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { PublicPageHeader } from "@/components/shared/public-page-header";
import { openGoogleMapsDirections } from "@/lib/directions";
import { getGalleryImages, type GalleryImageItem } from "@/lib/gallery-api";
import {
  DEFAULT_HOTEL_INFO,
  formatTime12Hour,
  getPublicAmenities,
  getPublicRooms,
  getPublicRoomTypes,
  safeLoad,
  type PublicAmenity,
  type PublicRoomType,
} from "@/lib/public-hotel-api";
import {
  getBestReviews,
  getHeroSetting,
  getHotelInfo,
  type HotelInfoResponse,
  type ReviewItem,
} from "@/lib/settings-api";
import { formatCurrency } from "@/lib/utils";
import { HeroLoadingSkeleton } from "@/components/shared/hero-loading-skeleton";
import type { RoomSummaryCounts } from "@/types/room";

const DEFAULT_ABOUT_HERO_FALLBACK =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=85";

export default function AboutVeloraPage() {
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(null);
  const [heroImageReady, setHeroImageReady] = useState(false);
  const [heroSkeletonMounted, setHeroSkeletonMounted] = useState(true);
  const skeletonTimerRef = useRef<number | null>(null);
  const [roomTypes, setRoomTypes] = useState<PublicRoomType[]>([]);
  const [amenities, setAmenities] = useState<PublicAmenity[]>([]);
  const [summaryCounts, setSummaryCounts] = useState<RoomSummaryCounts | undefined>(undefined);
  const [totalRooms, setTotalRooms] = useState(0);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [gallery, setGallery] = useState<GalleryImageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const [info, hero, types, amenityList, roomsData, bestReviews, galleryImages] =
        await Promise.all([
          safeLoad(() => getHotelInfo(), DEFAULT_HOTEL_INFO),
          safeLoad(() => getHeroSetting(), null),
          safeLoad(() => getPublicRoomTypes(), []),
          safeLoad(() => getPublicAmenities(), []),
          safeLoad(() => getPublicRooms(6), { totalRooms: 0, rooms: [] }),
          safeLoad(() => getBestReviews(6), []),
          safeLoad(() => getGalleryImages(), []),
        ]);

      if (!active) return;
      setHotelInfo(info);
      setHeroImageUrl(hero?.imageUrl || DEFAULT_ABOUT_HERO_FALLBACK);
      setRoomTypes(types);
      setAmenities(amenityList);
      setSummaryCounts(roomsData.summaryCounts);
      setTotalRooms(roomsData.totalRooms);
      setReviews(bestReviews);
      setGallery(galleryImages.slice(0, 4));
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
      if (skeletonTimerRef.current) {
        window.clearTimeout(skeletonTimerRef.current);
      }
    };
  }, []);

  const averageReviewScore = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const inventoryTotal = summaryCounts?.total ?? totalRooms;

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      <PublicPageHeader
        badgeIcon={<Building2 className="size-3.5" />}
        badgeText={`Welcome to ${hotelInfo.hotelName}`}
        title={hotelInfo.tagline || "Refined Stays & Thoughtful Hospitality"}
        subtitle={`${hotelInfo.hotelName} combines modern architectural comfort with attentive, round-the-clock service in Savar, Dhaka — built for effortless leisure escapes, executive travel, and milestone gatherings.`}
        actions={
          <>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
            >
              Explore Rooms & Suites
              <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => openGoogleMapsDirections(hotelInfo.address)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              <Navigation className="size-3.5 text-primary" />
              Get Directions
            </button>
          </>
        }
      />

      {/* Property Snapshot Bar */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Total Rooms & Suites
            </p>
            <p className="mt-2 font-serif text-3xl font-bold text-foreground">
              {loading ? "—" : inventoryTotal || "Available"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {summaryCounts
                ? `${summaryCounts.available} currently ready for check-in`
                : "Managed daily by Housekeeping"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Suite Tiers
            </p>
            <p className="mt-2 font-serif text-3xl font-bold text-foreground">
              {loading ? "—" : roomTypes.length || "Multiple"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tailored layouts for solo, family & VIP stays
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Property Amenities
            </p>
            <p className="mt-2 font-serif text-3xl font-bold text-foreground">
              {loading ? "—" : amenities.length || "Curated"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Smart climate, high-speed Wi-Fi & 24/7 support
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Verified Guest Rating
            </p>
            <div className="mt-2 flex items-center gap-2">
              <p className="font-serif text-3xl font-bold text-foreground">
                {loading ? "—" : averageReviewScore ? `${averageReviewScore}/5` : "Top Rated"}
              </p>
              <Star className="size-5 fill-amber-400 text-amber-400" />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {reviews.length > 0
                ? `From ${reviews.length} featured verified stays`
                : "Reviewed directly by stayed guests"}
            </p>
          </div>
        </div>
      </section>

      {/* Architectural Story + Property Details */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-16">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] items-center">
          <div className="relative aspect-[1.25] overflow-hidden rounded-3xl border border-border bg-background shadow-md">
            {heroSkeletonMounted && (
              <HeroLoadingSkeleton
                isLoading={!heroImageReady}
                visible={!heroImageReady}
              />
            )}
            {heroImageUrl && (
              <Image
                src={heroImageUrl}
                alt={`${hotelInfo.hotelName} sanctuary`}
                fill
                unoptimized
                onLoad={() => {
                  setHeroImageReady(true);
                  if (skeletonTimerRef.current) {
                    window.clearTimeout(skeletonTimerRef.current);
                  }
                  skeletonTimerRef.current = window.setTimeout(
                    () => setHeroSkeletonMounted(false),
                    750
                  );
                }}
                className={`object-cover transition-opacity duration-700 ease-out ${
                  heroImageReady ? "opacity-100" : "opacity-0"
                }`}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/20 bg-black/45 p-5 text-white backdrop-blur-md">
              <div className="flex items-start gap-3">
                <MapPin className="size-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">{hotelInfo.hotelName}</p>
                  <p className="text-xs text-white/80 mt-0.5">{hotelInfo.address}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <Sparkles className="size-3.5" />
              Our Hospitality Philosophy
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
              Designed Around Quiet Comfort and Reliable Care
            </h2>

            <p className="text-sm leading-7 text-muted-foreground">
              Every detail at {hotelInfo.hotelName} is structured around stress-free stays — from instant room availability and digital check-in verification to house-prepared dining delivered straight to your door and transparent billing in {hotelInfo.currency}.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Clock className="size-4 text-primary" />
                  Check-In & Check-Out
                </div>
                <p className="text-xs text-muted-foreground">
                  Check-in from <strong>{formatTime12Hour(hotelInfo.checkInTime)}</strong> · Check-out by{" "}
                  <strong>{formatTime12Hour(hotelInfo.checkOutTime)}</strong>
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <ShieldCheck className="size-4 text-primary" />
                  Direct Desk Support
                </div>
                <p className="text-xs text-muted-foreground">
                  24/7 Front Desk & Housekeeping dispatch via digital stay portal
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/40 p-5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Phone className="size-4 text-primary shrink-0" />
                <a href={`tel:${hotelInfo.phone}`} className="hover:text-foreground font-medium">
                  {hotelInfo.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Mail className="size-4 text-primary shrink-0" />
                <a href={`mailto:${hotelInfo.email}`} className="hover:text-foreground font-medium">
                  {hotelInfo.email}
                </a>
              </div>
              <div className="flex items-start gap-2.5 text-muted-foreground">
                <MapPin className="size-4 text-primary shrink-0 mt-0.5" />
                <span>{hotelInfo.address}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Suite Categories Overview */}
      {roomTypes.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Accommodations
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold">
                Suite Tiers at {hotelInfo.hotelName}
              </h2>
            </div>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              Browse All Rooms
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {roomTypes.map((rt) => (
              <div
                key={rt.id}
                className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-xs transition hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
                      <BedDouble className="size-3.5" />
                      {rt.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Up to {rt.defaultCapacity} guests
                    </span>
                  </div>

                  <p className="mt-4 text-xs leading-6 text-muted-foreground line-clamp-3">
                    {rt.description || `Thoughtfully appointed ${rt.name} residences designed for restful stays at ${hotelInfo.hotelName}.`}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Starting nightly rate</p>
                    <p className="font-serif text-xl font-bold text-foreground">
                      {formatCurrency(rt.minPrice)}
                    </p>
                  </div>
                  <Link
                    href={`/rooms?category=${encodeURIComponent(rt.name)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-primary hover:text-primary-foreground"
                  >
                    View {rt.roomsCount}
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Amenities Included */}
      {amenities.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
          <div className="rounded-3xl border border-border bg-card p-8 sm:p-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  In-Room & Property Standards
                </p>
                <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold">
                  Amenities Available Across Our Stays
                </h2>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                View All Hotel Services
                <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {amenities.map((amenity) => (
                <div
                  key={amenity.id}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-medium"
                >
                  <CheckCircle2 className="size-4 text-primary shrink-0" />
                  <span className="truncate">{amenity.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Verified Guest Feedback */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Verified Guest Voices
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold">
              What Guests Say About {hotelInfo.hotelName}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.slice(0, 3).map((review) => (
              <div
                key={review.id}
                className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star key={idx} className="size-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {review.roomName || "Verified Stay"}
                    </span>
                  </div>

                  <p className="text-xs leading-6 text-muted-foreground line-clamp-4">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-border/60 flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">{review.userName}</span>
                  <span className="text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Gallery Strip */}
      {gallery.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Visual Glimpse
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold">Inside {hotelInfo.hotelName}</h2>
            </div>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              Open Full Gallery
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {gallery.map((item) => (
              <Link
                key={item.id}
                href={`/gallery?category=${encodeURIComponent(item.category)}`}
                className="group relative aspect-[1.2] overflow-hidden rounded-2xl border border-border"
              >
                <Image
                  src={item.imageUrl || item.src}
                  alt={item.title}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="text-[10px] uppercase tracking-wider text-white/75">{item.category}</p>
                  <p className="text-xs font-semibold truncate">{item.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
