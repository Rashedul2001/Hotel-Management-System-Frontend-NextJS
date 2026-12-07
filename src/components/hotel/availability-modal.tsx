"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  CalendarDays,
  BedDouble,
  Users,
  Star,
  ArrowRight,
  X,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Room } from "@/types/room";
import { formatCurrency } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";
import { formatDateToDDMMYYYY } from "@/lib/date-utils";
import { addDays } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface AvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalRoom: Room;
  alternativeRooms: Room[];
  checkInDate?: Date;
  checkOutDate?: Date;
  onDatesChange?: (checkIn: Date | undefined, checkOut: Date | undefined) => void;
  onRecheck?: () => void;
  isChecking?: boolean;
}

export function AvailabilityModal({
  isOpen,
  onClose,
  originalRoom,
  alternativeRooms,
  checkInDate,
  checkOutDate,
  onDatesChange,
  onRecheck,
  isChecking = false,
}: AvailabilityModalProps) {
  const [draftCheckIn, setDraftCheckIn] = useState<Date | undefined>(checkInDate);
  const [draftCheckOut, setDraftCheckOut] = useState<Date | undefined>(checkOutDate);
  const [syncedProps, setSyncedProps] = useState({ isOpen, checkInDate, checkOutDate });

  if (
    isOpen !== syncedProps.isOpen ||
    (isOpen && (checkInDate !== syncedProps.checkInDate || checkOutDate !== syncedProps.checkOutDate))
  ) {
    setSyncedProps({ isOpen, checkInDate, checkOutDate });
    if (isOpen) {
      setDraftCheckIn(checkInDate);
      setDraftCheckOut(checkOutDate);
    }
  }

  const handleDateChange = (inDate: Date | undefined, outDate: Date | undefined) => {
    setDraftCheckIn(inDate);
    setDraftCheckOut(outDate);
    onDatesChange?.(inDate, outDate);
  };

  const checkInStr = draftCheckIn ? formatDateToDDMMYYYY(draftCheckIn) : "";
  const checkOutStr = draftCheckOut ? formatDateToDDMMYYYY(draftCheckOut) : "";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-3xl sm:max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-background border border-border p-0 gap-0 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-border bg-muted/30">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertCircle className="size-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Stay Availability
              </p>
              <DialogTitle className="text-xl sm:text-2xl font-serif font-semibold text-foreground mt-0.5">
                Room unavailable for selected dates
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-1 max-w-xl">
                <span className="font-medium text-foreground">{originalRoom.name}</span> is
                currently reserved for these dates. You can select different dates or
                enjoy one of these wonderful available rooms in the same category:
              </DialogDescription>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Date Adjustment Bar */}
        <div className="p-5 border-b border-border bg-card">
          <div className="flex flex-col sm:flex-row items-end gap-3">
            <div className="flex-1 w-full space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Check-in Date
              </label>
              <DatePicker
                date={draftCheckIn}
                onDateChange={(d) => {
                  const newCheckOut =
                    d && draftCheckOut && draftCheckOut <= d ? addDays(d, 1) : draftCheckOut;
                  handleDateChange(d, newCheckOut);
                }}
                minDate={new Date()}
                placeholder="Select check-in"
                buttonClassName="h-10 text-xs"
              />
            </div>

            <div className="flex-1 w-full space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Check-out Date
              </label>
              <DatePicker
                date={draftCheckOut}
                onDateChange={(d) => handleDateChange(draftCheckIn, d)}
                minDate={draftCheckIn ? addDays(draftCheckIn, 1) : addDays(new Date(), 1)}
                placeholder="Select check-out"
                buttonClassName="h-10 text-xs"
              />
            </div>

            {onRecheck && (
              <button
                type="button"
                disabled={isChecking || !draftCheckIn || !draftCheckOut}
                onClick={onRecheck}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs flex items-center gap-1.5 hover:opacity-90 transition disabled:opacity-50 shrink-0 w-full sm:w-auto justify-center"
              >
                <RefreshCw className={`size-3.5 ${isChecking ? "animate-spin" : ""}`} />
                {isChecking ? "Checking..." : "Check Again"}
              </button>
            )}
          </div>
        </div>

        {/* Alternative Rooms List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Available Alternative Rooms ({alternativeRooms.length})
            </h3>
            <span className="text-xs text-muted-foreground">Category: {originalRoom.category}</span>
          </div>

          {alternativeRooms.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground border border-dashed border-border rounded-2xl">
              <CalendarDays className="size-8 mx-auto opacity-40 mb-2" />
              <p className="font-medium text-foreground">No rooms found in this exact category</p>
              <p className="text-xs mt-1">Please try modifying your dates or explore our all rooms page.</p>
              <Link
                href="/rooms"
                onClick={onClose}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                Browse all available rooms <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {alternativeRooms.slice(0, 4).map((alt) => {
                const img =
                  alt.images?.[0]?.imageUrl ||
                  "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80";
                const checkoutLink = `/checkout?room=${alt.id}${
                  checkInStr ? `&checkIn=${encodeURIComponent(checkInStr)}` : ""
                }${checkOutStr ? `&checkOut=${encodeURIComponent(checkOutStr)}` : ""}`;
                const roomLink = `/rooms/${alt.id}${
                  checkInStr ? `?checkIn=${encodeURIComponent(checkInStr)}` : ""
                }${checkOutStr ? `&checkOut=${encodeURIComponent(checkOutStr)}` : ""}`;

                return (
                  <div
                    key={alt.id}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-card overflow-hidden hover:border-primary/50 transition duration-200 hover:shadow-md"
                  >
                    <div className="relative aspect-[1.7] w-full overflow-hidden bg-muted">
                      <Image
                        src={img}
                        alt={alt.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 640px) 100vw, 360px"
                      />
                      <div className="absolute top-2.5 left-2.5">
                        <span className="rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-semibold text-foreground backdrop-blur-md">
                          {alt.category}
                        </span>
                      </div>
                      <div className="absolute bottom-2.5 right-2.5">
                        <span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                          <Star className="size-3 fill-amber-400 text-amber-400" />
                          {(alt.totalReviews || 0) > 0 && alt.averageRating > 0 ? alt.averageRating.toFixed(1) : "New"}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 flex flex-col flex-1 justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-base text-foreground line-clamp-1">
                            {alt.name}
                          </h4>
                          <span className="text-base font-bold text-foreground shrink-0">
                            {formatCurrency(alt.price)}
                            <span className="text-[11px] text-muted-foreground font-normal">
                              /nt
                            </span>
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <BedDouble className="size-3.5 text-primary" />
                            {alt.bedCount} {alt.bedType}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5 text-primary" />
                            {alt.capacity} guests
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-border flex items-center gap-2">
                        <Link
                          href={roomLink}
                          onClick={onClose}
                          className="flex-1 py-2 text-center rounded-xl border border-border text-xs font-semibold hover:bg-muted transition"
                        >
                          View Details
                        </Link>
                        <Link
                          href={checkoutLink}
                          onClick={onClose}
                          className="flex-1 py-2 text-center rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition flex items-center justify-center gap-1"
                        >
                          Book This Room <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            All prices and room features subject to hotel availability and policies.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition"
          >
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
