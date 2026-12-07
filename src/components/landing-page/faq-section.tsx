"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import { faqs } from "@/lib/hotel-mock-data";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";

export function FaqSection() {
  const [hotelInfo, setHotelInfo] = React.useState<HotelInfoResponse | null>(null);

  React.useEffect(() => {
    let active = true;
    getHotelInfo()
      .then((data) => {
        if (active) setHotelInfo(data);
      })
      .catch(() => {
        // Keep static fallback timing if settings fetch fails
      });
    return () => {
      active = false;
    };
  }, []);

  const dynamicFaqs = React.useMemo(() => {
    const checkIn = hotelInfo?.checkInTime || "2:00 PM";
    const checkOut = hotelInfo?.checkOutTime || "12:00 PM";
    return faqs.map((faq, idx) =>
      idx === 0
        ? {
            ...faq,
            answer: `Check-in begins at ${checkIn} and check-out is at ${checkOut}. Early check-in and late check-out may be available depending on occupancy.`,
          }
        : faq
    );
  }, [hotelInfo]);

  return (
    <section className="border-t py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:px-10">
        <div>
          <p className="text-sm font-semibold tracking-[0.18em] text-primary uppercase">
            Good to know
          </p>

          <h2 className="mt-4 font-serif text-4xl sm:text-5xl">
            Frequently asked questions.
          </h2>

          <p className="mt-5 max-w-md text-sm leading-6 text-muted-foreground">
            Everything you need to know before your stay.
          </p>
        </div>

        <div className="divide-y rounded-3xl border px-6">
          {dynamicFaqs.map((faq) => (
            <details key={faq.question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-6 font-medium marker:hidden">
                {faq.question}

                <Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" />
              </summary>

              <p className="max-w-2xl pb-6 pr-8 text-sm leading-7 text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}