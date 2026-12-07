"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bed,
  CreditCard,
  Loader2,
  LogIn,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { IsoDatePicker } from "@/components/ui/date-picker";
import { getRooms, type Room } from "@/lib/admin-rooms-api";
import { createStaffReservation, type StaffCreateBookingInput } from "@/lib/reservations-api";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";
import { formatBDT } from "@/lib/dashboard-api";
import { formatLocalIsoDate } from "@/lib/date-utils";
import { toast } from "sonner";

interface WalkInFormValues {
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  paymentMethod: string;
  paymentStatus: "Paid" | "Pending";
  createGuestAccount: boolean;
}

function getInitialWalkInDates() {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {
    today: formatLocalIsoDate(now),
    tomorrow: formatLocalIsoDate(tomorrow),
  };
}

export default function WalkInPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);

  const initialDates = getInitialWalkInDates();
  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<WalkInFormValues>({
    defaultValues: {
      roomId: "",
      checkInDate: initialDates.today,
      checkOutDate: initialDates.tomorrow,
      guestsCount: 1,
      guestName: "",
      guestEmail: "",
      guestPhone: "",
      specialRequests: "",
      paymentMethod: "Cash",
      paymentStatus: "Paid",
      createGuestAccount: true,
    },
  });

  const roomId = watch("roomId");
  const checkInDate = watch("checkInDate");
  const checkOutDate = watch("checkOutDate");
  const guestName = watch("guestName");

  useEffect(() => {
    let active = true;
    getHotelInfo()
      .then((info) => {
        if (active) setHotelInfo(info);
      })
      .catch(() => {});
    async function loadRooms() {
      try {
        setLoadingRooms(true);
        const res = await getRooms({ pageSize: 100 });
        if (!active) return;
        const availableRooms = (res.rooms || []).filter(
          (r) => r.status.toLowerCase() === "available"
        );
        const roomList = availableRooms.length > 0 ? availableRooms : res.rooms || [];
        setRooms(roomList);
        if (roomList.length > 0) {
          setValue("roomId", roomList[0].id);
        }
      } catch (err) {
        console.warn("Failed to load rooms:", err);
      } finally {
        if (active) setLoadingRooms(false);
      }
    }

    void loadRooms();
    return () => {
      active = false;
    };
  }, [setValue]);

  const selectedRoom = rooms.find((r) => r.id === roomId);

  const checkInMs = new Date(checkInDate).getTime();
  const checkOutMs = new Date(checkOutDate).getTime();
  const calculatedNights = Math.max(1, Math.round((checkOutMs - checkInMs) / (1000 * 60 * 60 * 24)));
  const calculatedTotal = (selectedRoom?.price || 0) * calculatedNights;

  const onSubmitWalkIn = async (values: WalkInFormValues) => {
    if (!values.roomId) {
      toast.error("Please select an available room.");
      return;
    }
    if (!values.guestName.trim()) {
      toast.error("Please enter guest name.");
      return;
    }
    if (new Date(values.checkOutDate) <= new Date(values.checkInDate)) {
      toast.error("Check-out date must be after check-in date.");
      return;
    }

    try {
      const payload: StaffCreateBookingInput = {
        roomId: values.roomId,
        checkInDate: values.checkInDate,
        checkOutDate: values.checkOutDate,
        guestsCount: Number(values.guestsCount),
        guestName: values.guestName.trim(),
        guestEmail:
          values.guestEmail.trim() ||
          (() => {
            const fallbackBase = hotelInfo.fallbackGuestEmail || hotelInfo.email || "guest@velorahotels.com";
            const domain = fallbackBase.includes("@") ? fallbackBase.split("@")[1] : "velorahotels.com";
            const slug = values.guestName.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".") || "guest";
            return `${slug}@${domain}`;
          })(),
        guestPhone:
          values.guestPhone.trim() ||
          hotelInfo.fallbackGuestPhone ||
          hotelInfo.phone ||
          DEFAULT_HOTEL_INFO.phone,
        specialRequests: values.specialRequests.trim(),
        arrivalTime: "Now (Walk-In)",
        totalPrice: calculatedTotal,
        paymentMethod: values.paymentMethod,
        paymentStatus: values.paymentStatus,
        status: "CheckedIn",
        createGuestAccount: values.createGuestAccount,
      };

      await createStaffReservation(payload);
      toast.success(`Walk-In Guest ${values.guestName} checked in to Room #${selectedRoom?.roomNumber || ""}! Key issued.`);
      router.push("/pms/front-desk/in-house");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to execute walk-in check-in");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 pb-6">
        <div className="flex items-center gap-3">
          <Link href="/pms/front-desk">
            <Button variant="ghost" size="sm" className="rounded-xl h-9 w-9 p-0">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
              <LogIn className="h-3.5 w-3.5" /> Front Office Walk-In Registration
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Walk-In Immediate Check-In
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Register guests arriving in-person at the front desk, select available room units, collect payment, and issue physical room keys.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmitWalkIn)} className="space-y-6">
        {/* Guest Details */}
        <div className="p-5 sm:p-6 rounded-3xl bg-card border border-border shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-foreground">1. Guest Identification</h3>
              <p className="text-xs text-muted-foreground">Verify guest name and contact information</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground mb-1 block">Full Name *</label>
              <Input
                required
                placeholder="e.g. Asif Mahmud"
                {...register("guestName", { required: true })}
                className="rounded-xl h-10 text-xs md:text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Phone Number *</label>
              <Input
                required
                placeholder="+880 1711-223344"
                {...register("guestPhone", { required: true })}
                className="rounded-xl h-10 text-xs md:text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Email Address (Optional)</label>
              <Input
                type="email"
                placeholder="guest@example.com"
                {...register("guestEmail")}
                className="rounded-xl h-10 text-xs md:text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Special Requests</label>
              <Input
                placeholder="Extra towels, quiet room, upper floor..."
                {...register("specialRequests")}
                className="rounded-xl h-10 text-xs md:text-xs"
              />
            </div>

            <div className="sm:col-span-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <Controller
                  name="createGuestAccount"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    />
                  )}
                />
                <span>Auto-enroll guest in Velora Rewards &amp; Portal (when email provided)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Room & Stay */}
        <div className="p-5 sm:p-6 rounded-3xl bg-card border border-border shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Bed className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-foreground">2. Select Available Room Inventory</h3>
              <p className="text-xs text-muted-foreground">Pick from ready-to-occupy rooms</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground mb-1 block">Check-In Date</label>
              <Controller
                name="checkInDate"
                control={control}
                render={({ field }) => (
                  <IsoDatePicker
                    value={field.value}
                    onChange={(val) => val && field.onChange(val)}
                    buttonClassName="rounded-xl h-10 text-xs bg-background"
                  />
                )}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Check-Out Date *</label>
              <Controller
                name="checkOutDate"
                control={control}
                render={({ field }) => (
                  <IsoDatePicker
                    value={field.value}
                    min={checkInDate}
                    onChange={(val) => val && field.onChange(val)}
                    buttonClassName="rounded-xl h-10 text-xs bg-background"
                  />
                )}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Guests Count</label>
              <Input
                type="number"
                min={1}
                max={selectedRoom?.capacity || 6}
                {...register("guestsCount", { valueAsNumber: true })}
                className="rounded-xl h-10 text-xs md:text-xs"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-foreground mb-1 block">Available Rooms *</label>
            {loadingRooms ? (
              <div className="flex items-center gap-2 p-3 border rounded-2xl text-xs text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading room inventory...
              </div>
            ) : (
              <Controller
                name="roomId"
                control={control}
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    placeholder="Select available room"
                    className="w-full h-11 rounded-2xl border border-input bg-background px-3 text-xs shadow-xs"
                    options={rooms.map((r) => ({
                      value: r.id,
                      label: `Room #${r.roomNumber} — ${r.name} (${r.category}) • Floor ${r.floor} • ${formatBDT(r.price)}/night • Status: ${r.status}`,
                    }))}
                  />
                )}
              />
            )}
          </div>

          {selectedRoom && (
            <div className="p-4 rounded-2xl bg-muted/30 border border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-foreground text-sm">Room #{selectedRoom.roomNumber} - {selectedRoom.name}</span>
                <p className="text-muted-foreground mt-0.5">
                  Category: {selectedRoom.category} • Floor: {selectedRoom.floor} • Max {selectedRoom.capacity} Guests
                </p>
              </div>

              <div className="text-right sm:border-l sm:border-border sm:pl-4">
                <span className="text-muted-foreground text-[11px] block">{calculatedNights} Night{calculatedNights > 1 ? "s" : ""}</span>
                <span className="text-lg font-extrabold text-primary">{formatBDT(calculatedTotal)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Payment & Immediate Check-In */}
        <div className="p-5 sm:p-6 rounded-3xl bg-card border border-border shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-foreground">3. Payment &amp; Key Handover</h3>
              <p className="text-xs text-muted-foreground">Front desk tender method and immediate room key card release</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-foreground mb-1 block">Payment Tender Method</label>
              <Controller
                name="paymentMethod"
                control={control}
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                    options={[
                      { value: "Cash", label: "Cash (Front Desk)" },
                      { value: "Credit Card", label: "Credit Card (POS Terminal)" },
                      { value: "Debit Card", label: "Debit Card" },
                      { value: "Pay at Hotel", label: "Pay at Check-Out" },
                    ]}
                  />
                )}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Folio Status</label>
              <Controller
                name="paymentStatus"
                control={control}
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={(v) => field.onChange(v as "Paid" | "Pending")}
                    className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                    options={[
                      { value: "Paid", label: "Paid / Settled in Full" },
                      { value: "Pending", label: "Pending / Settle at Checkout" },
                    ]}
                  />
                )}
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/pms/front-desk">
            <Button type="button" variant="outline" className="rounded-xl text-xs">
              Cancel
            </Button>
          </Link>

          <Button
            type="submit"
            disabled={isSubmitting || !roomId || !guestName.trim()}
            className="rounded-xl text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs px-6 h-10"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processing Check-In...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Check In &amp; Issue Room Key
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
