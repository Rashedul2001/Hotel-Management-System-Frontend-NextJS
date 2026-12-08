"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Clock,
  Compass,
  Gift,
  MapPin,
  Navigation,
  Sparkles,
} from "lucide-react";
import { PublicPageHeader } from "@/components/shared/public-page-header";
import { openGoogleMapsDirections } from "@/lib/directions";
import { getGalleryImages, type GalleryImageItem } from "@/lib/gallery-api";
import {
  DEFAULT_HOTEL_INFO,
  getPublicRoomTypes,
  safeLoad,
  type PublicRoomType,
} from "@/lib/public-hotel-api";
import { getActiveOffers, getHotelInfo, type HotelInfoResponse, type OfferItem } from "@/lib/settings-api";
import { cn, formatCurrency } from "@/lib/utils";

const EXPERIENCE_CATEGORIES = ["All", "Experiences", "Wellness", "Dining", "Exterior", "Rooms"];

export default function ExperiencesPage() {
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [gallery, setGallery] = useState<GalleryImageItem[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<PublicRoomType[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const [info, images, activeOffers, types] = await Promise.all([
        safeLoad(() => getHotelInfo(), DEFAULT_HOTEL_INFO),
        safeLoad(() => getGalleryImages(), []),
        safeLoad(() => getActiveOffers(), []),
        safeLoad(() => getPublicRoomTypes(), []),
      ]);

      if (!active) return;
      setHotelInfo(info);
      setGallery(images);
      setOffers(activeOffers);
      setRoomTypes(types);
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const filteredGallery = useMemo(() => {
    if (selectedCategory === "All") return gallery;
    return gallery.filter(
      (item) => item.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [gallery, selectedCategory]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      <PublicPageHeader
        badgeIcon={<Compass className="size-3.5" />}
        badgeText={`Curated Moments · ${hotelInfo.hotelName}`}
        title="Stay Experiences, Packages & Spaces"
        subtitle={`Explore spaces across ${hotelInfo.hotelName}, seasonal stay packages with instant savings, and tailored suite categories designed for memorable visits in Dhaka.`}
        actions={
          <>
            <Link
              href="/offers"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
            >
              View All Seasonal Offers
              <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => openGoogleMapsDirections(hotelInfo.address)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              <Navigation className="size-3.5 text-primary" />
              Locate Velora
            </button>
          </>
        }
      />

      {/* Curated Visual Experiences (Live Gallery) */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Spaces & Atmosphere
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold">
              Captured Moments at {hotelInfo.hotelName}
            </h2>
          </div>

          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            Open Full Lightbox Gallery
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 pb-6">
          {EXPERIENCE_CATEGORIES.map((category) => (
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

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="aspect-[1.2] rounded-3xl border border-border bg-muted animate-pulse"
              />
            ))}
          </div>
        ) : filteredGallery.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card py-14 text-center px-6">
            <Compass className="size-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm font-semibold text-foreground">
              No photographs in &ldquo;{selectedCategory}&rdquo; yet
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className="mt-3 text-xs font-semibold text-primary hover:underline"
            >
              Show All Spaces
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredGallery.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href={`/gallery?category=${encodeURIComponent(item.category)}`}
                className="group relative aspect-[1.2] overflow-hidden rounded-3xl border border-border shadow-xs"
              >
                <Image
                  src={item.imageUrl || item.src}
                  alt={item.title}
                  fill
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                <div className="absolute top-4 left-4">
                  <span className="rounded-full bg-black/55 backdrop-blur px-3 py-1 text-[11px] font-semibold text-white">
                    {item.category}
                  </span>
                </div>

                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <h3 className="font-serif text-xl font-bold">{item.title}</h3>
                  {item.description ? (
                    <p className="mt-1 text-xs text-white/80 line-clamp-2">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Active Stay Offers */}
      {offers.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Exclusive Rate Reductions
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold">
                Live Stay Packages & Offers
              </h2>
            </div>
            <Link
              href="/offers"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              See Full Offer Terms
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => {
              const offerHref = offer.roomId
                ? `/rooms/${offer.roomId}?offerId=${offer.id}`
                : offer.category
                ? `/rooms?category=${encodeURIComponent(offer.category)}&offerId=${offer.id}`
                : `/rooms?offerId=${offer.id}`;

              return (
                <article
                  key={offer.id}
                  className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card shadow-xs transition hover:border-primary/40 hover:shadow-lg"
                >
                  <div>
                    <div className="relative aspect-[1.4] overflow-hidden">
                      <Image
                        src={
                          offer.imageUrl ||
                          "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80"
                        }
                        alt={offer.title}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <span className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                        <Gift className="size-3.5" />
                        {offer.discount}
                      </span>
                      {offer.validUntil && (
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white backdrop-blur">
                          <Clock className="size-3" />
                          Until {new Date(offer.validUntil).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="p-6 space-y-2">
                      <h3 className="font-serif text-2xl font-bold text-foreground">
                        {offer.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground line-clamp-3">
                        {offer.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <Link
                      href={offerHref}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                    >
                      Claim Offer on Eligible Rooms
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Room Tiers Showcase */}
      {roomTypes.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-20">
          <div className="rounded-3xl border border-border bg-muted/40 p-8 sm:p-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  Choose Your Stay
                </p>
                <h2 className="mt-1 font-serif text-3xl font-bold">
                  Room Tiers Tailored to Your Journey
                </h2>
              </div>
              <Link
                href="/rooms"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                Compare All Rooms
                <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {roomTypes.map((rt) => (
                <div
                  key={rt.id}
                  className="rounded-2xl border border-border bg-card p-6 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                        <BedDouble className="size-4" />
                        {rt.name}
                      </span>
                      <span>{rt.availableRoomsCount} ready now</span>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-muted-foreground line-clamp-3">
                      {rt.description ||
                        `Spacious ${rt.name} accommodations crafted for peaceful nights at ${hotelInfo.hotelName}.`}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Rate range</p>
                      <p className="font-serif text-lg font-bold text-foreground">
                        {formatCurrency(rt.minPrice)}
                        {rt.maxPrice > rt.minPrice ? ` – ${formatCurrency(rt.maxPrice)}` : ""}
                      </p>
                    </div>
                    <Link
                      href={`/rooms?category=${encodeURIComponent(rt.name)}`}
                      className="rounded-xl border border-border px-3.5 py-2 text-xs font-semibold hover:bg-primary hover:text-primary-foreground hover:border-primary transition"
                    >
                      Explore
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Location Reminder */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-16">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
              <MapPin className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                Visit {hotelInfo.hotelName}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">{hotelInfo.address}</p>
            </div>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Ask Concierge
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
