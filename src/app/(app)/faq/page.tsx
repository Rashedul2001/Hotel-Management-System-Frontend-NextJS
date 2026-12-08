"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  HelpCircle,
  Mail,
  Phone,
  Plus,
  Search,
} from "lucide-react";
import { PublicPageHeader } from "@/components/shared/public-page-header";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_HOTEL_INFO,
  formatTime12Hour,
  getPublicAmenities,
  getPublicRoomTypes,
  safeLoad,
  type PublicAmenity,
  type PublicRoomType,
} from "@/lib/public-hotel-api";
import { getPublicKnowledgeEntries, type KnowledgeEntry } from "@/lib/knowledge-api";
import { getActiveOffers, getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { cn, formatCurrency } from "@/lib/utils";

interface FaqItem {
  category: string;
  question: string;
  answer: string;
}

const FAQ_CATEGORIES = [
  "All",
  "Check-In & Policies",
  "Reservations & Payments",
  "Dining & Services",
  "Location & Amenities",
];

export default function FaqPage() {
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);
  const [roomTypes, setRoomTypes] = useState<PublicRoomType[]>([]);
  const [amenities, setAmenities] = useState<PublicAmenity[]>([]);
  const [offersCount, setOffersCount] = useState(0);
  const [liveFaqs, setLiveFaqs] = useState<KnowledgeEntry[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      const [info, types, amenityList, offers, knowledgeFaqs] = await Promise.all([
        safeLoad(() => getHotelInfo(), DEFAULT_HOTEL_INFO),
        safeLoad(() => getPublicRoomTypes(), []),
        safeLoad(() => getPublicAmenities(), []),
        safeLoad(() => getActiveOffers(), []),
        safeLoad(() => getPublicKnowledgeEntries("Faq"), []),
      ]);

      if (!active) return;
      setHotelInfo(info);
      setRoomTypes(types);
      setAmenities(amenityList);
      setOffersCount(offers.length);
      setLiveFaqs(knowledgeFaqs);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const faqs: FaqItem[] = useMemo(() => {
    if (liveFaqs.length > 0) {
      return liveFaqs.map((entry) => ({
        category: entry.category,
        question: entry.title,
        answer: entry.content,
      }));
    }

    const checkInFormatted = formatTime12Hour(hotelInfo.checkInTime);
    const checkOutFormatted = formatTime12Hour(hotelInfo.checkOutTime);
    const lowestPrice =
      roomTypes.length > 0
        ? Math.min(...roomTypes.map((r) => r.minPrice).filter((p) => p > 0))
        : null;
    const categoryNames = roomTypes.map((r) => r.name).join(", ");
    const topAmenities = amenities
      .slice(0, 8)
      .map((a) => a.name)
      .join(", ");

    return [
      {
        category: "Check-In & Policies",
        question: `What are the official check-in and check-out times at ${hotelInfo.hotelName}?`,
        answer: `Standard check-in begins at ${checkInFormatted}, and check-out is until ${checkOutFormatted}. Early check-in or late check-out requests may be accommodated subject to room readiness and Front Desk approval.`,
      },
      {
        category: "Check-In & Policies",
        question: "What identification is required when checking in?",
        answer:
          "Every adult guest must present a valid government-issued photo ID (National ID Card, Passport, or Driving License) at the Front Desk upon arrival.",
      },
      {
        category: "Check-In & Policies",
        question: "What is your booking cancellation and refund policy?",
        answer:
          "Hotel Velora follows a transparent tiered refund policy: cancel 7 or more days (168+ hours) before check-in for a 100% refund; cancel between 3 and 6 days (72–167 hours) before check-in for a 50% refund; cancellations within 72 hours or no-shows are non-refundable (0%).",
      },
      {
        category: "Reservations & Payments",
        question: "Which payment methods are accepted?",
        answer: `All room bookings and services are billed in ${hotelInfo.currency}. Online payments are processed securely via SSLCommerz supporting Visa/Mastercard, bKash, Nagad, and Internet Banking. Pay-at-Hotel options are also supported on eligible reservations and settled upon arrival or check-out.`,
      },
      {
        category: "Reservations & Payments",
        question: "What room tiers and nightly rates do you offer?",
        answer: categoryNames
          ? `We currently feature ${roomTypes.length} suite categories (${categoryNames})${
              lowestPrice ? ` starting from ${formatCurrency(lowestPrice)} per night` : ""
            }. Visit Rooms & Suites to check live date availability.`
          : "Visit our Rooms & Suites catalog to inspect real-time nightly rates, photos, bed configurations, and guest capacity.",
      },
      {
        category: "Reservations & Payments",
        question: "How do seasonal offers and room discounts work?",
        answer: `${
          offersCount > 0
            ? `There are currently ${offersCount} active seasonal offers available on our Offers page. `
            : ""
        }Selecting an offer card takes you to eligible rooms and applies the verified promotional discount automatically during reservation checkout — no manual code hunting required.`,
      },
      {
        category: "Dining & Services",
        question: "How does In-Room Dining work during my stay?",
        answer:
          "Checked-in guests can browse live menu items under Dining / In-Room Dining, place an order to their room number, and choose either Charge to Room Folio (settled at check-out) or Pay on Delivery.",
      },
      {
        category: "Dining & Services",
        question: "Can I organize corporate meetings, banquets, or events?",
        answer: `Yes. Our Events & Catering team handles corporate conferences, weddings, and private gatherings. Submit an inquiry under "Events & Weddings" on our Contact page or reach ${hotelInfo.email}.`,
      },
      {
        category: "Location & Amenities",
        question: `Where is ${hotelInfo.hotelName} located?`,
        answer: `We are located at ${hotelInfo.address}. You can open turnkey GPS directions from the Location section or Contact page anytime.`,
      },
      {
        category: "Location & Amenities",
        question: "What amenities are available across Hotel Velora rooms?",
        answer: topAmenities
          ? `Configured amenities include ${topAmenities}${
              amenities.length > 8 ? ` (and ${amenities.length - 8} more across select suites)` : ""
            }. Each room listing displays its exact included features.`
          : "Rooms feature high-speed Wi-Fi, climate control, smart entertainment, private bath essentials, and 24/7 housekeeping support.",
      },
    ];
  }, [liveFaqs, hotelInfo, roomTypes, amenities, offersCount]);

  const categories = useMemo(() => {
    const dynamicCats = Array.from(new Set(faqs.map((f) => f.category)));
    return dynamicCats.length > 0 ? ["All", ...dynamicCats] : FAQ_CATEGORIES;
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faqs.filter((item) => {
      const matchesCat =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [faqs, selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      <PublicPageHeader
        badgeIcon={<HelpCircle className="size-3.5" />}
        badgeText="Guest Information Center"
        title="Frequently Asked Questions"
        subtitle={`Everything you need to know about reservations, check-in schedules, payments, dining, and policies at ${hotelInfo.hotelName}.`}
      />

      <section className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10 pt-14">
        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold border transition",
                  selectedCategory === category
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                )}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions..."
              className="h-9 w-full md:w-64 rounded-xl border border-input bg-card pl-10 pr-3 py-2 text-xs md:text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
        </div>

        {/* Accordion List */}
        {filteredFaqs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card py-14 text-center px-6">
            <HelpCircle className="size-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm font-semibold text-foreground">
              No matching answers found
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Try a different keyword or reach our 24/7 Front Desk directly.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
              }}
              className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              Show All Questions
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-3xl border border-border bg-card px-6 sm:px-8 shadow-xs">
            {filteredFaqs.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-6 text-sm sm:text-base font-semibold text-foreground marker:hidden">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-primary mb-1">
                      {faq.category}
                    </span>
                    <span>{faq.question}</span>
                  </div>
                  <Plus className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-6 pr-8 text-xs sm:text-sm leading-7 text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        )}

        {/* Direct Support Block */}
        <div className="mt-12 rounded-3xl border border-border bg-muted/40 p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Still Have a Question?
            </h2>
            <p className="text-xs text-muted-foreground max-w-xl">
              Our Front Desk team is available 24/7 for reservations, special stay arrangements, and billing assistance.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-foreground">
              <a
                href={`tel:${hotelInfo.phone}`}
                className="inline-flex items-center gap-1.5 hover:text-primary"
              >
                <Phone className="size-3.5 text-primary" />
                {hotelInfo.phone}
              </a>
              <a
                href={`mailto:${hotelInfo.email}`}
                className="inline-flex items-center gap-1.5 hover:text-primary"
              >
                <Mail className="size-3.5 text-primary" />
                {hotelInfo.email}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Contact Guest Support
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Terms & Policies
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
