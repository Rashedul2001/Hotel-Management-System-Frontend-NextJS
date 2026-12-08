"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  X,
  User,
  CreditCard,
  Bed,
  CheckCircle2,
  LogIn,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { IsoDatePicker } from "@/components/ui/date-picker";
import { BdTimePicker } from "@/components/ui/bd-time-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { getRooms, type Room } from "@/lib/admin-rooms-api";
import { createStaffReservation, type StaffCreateBookingInput } from "@/lib/reservations-api";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";
import { formatBDT } from "@/lib/dashboard-api";
import { formatLocalIsoDate } from "@/lib/date-utils";
import { toast } from "sonner";

interface CreateReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultStatus?: "Confirmed" | "CheckedIn";
  defaultRoomId?: string;
  defaultCheckInDate?: string;
  defaultCheckOutDate?: string;
}

interface ReservationFormValues {
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  guestName: string;
  guestNidNumber: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  arrivalTime: string;
  paymentMethod: string;
  paymentStatus: "Paid" | "Pending";
  status: "Confirmed" | "CheckedIn";
  bookingSource: "WalkIn" | "Phone" | "Corporate";
  createGuestAccount: boolean;
}

function getInitialDates() {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {
    today: formatLocalIsoDate(now),
    tomorrow: formatLocalIsoDate(tomorrow),
  };
}

export function CreateReservationModal({
  isOpen,
  onClose,
  onSuccess,
  defaultStatus = "Confirmed",
  defaultRoomId,
  defaultCheckInDate,
  defaultCheckOutDate,
}: CreateReservationModalProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);

  useEffect(() => {
    getHotelInfo()
      .then((info) => setHotelInfo(info))
      .catch(() => {});
  }, []);

  const initialDates = getInitialDates();
  const {
    register,
    control,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ReservationFormValues>({
    defaultValues: {
      roomId: "",
      checkInDate: initialDates.today,
      checkOutDate: initialDates.tomorrow,
      guestsCount: 1,
      guestName: "",
      guestNidNumber: "",
      guestEmail: "",
      guestPhone: "",
      specialRequests: "",
      arrivalTime: "2:00 PM",
      paymentMethod: "Cash",
      paymentStatus: "Paid",
      status: defaultStatus,
      bookingSource: "WalkIn",
      createGuestAccount: true,
    },
  });

  const roomId = watch("roomId");
  const checkInDate = watch("checkInDate");
  const checkOutDate = watch("checkOutDate");
  const guestName = watch("guestName");
  const status = watch("status");

  const loadRooms = useCallback(async () => {
    try {
      setLoadingRooms(true);
      const res = await getRooms({ pageSize: 100 });
      setRooms(res.rooms || []);
      if (res.rooms?.length) {
        const preferred = defaultRoomId ? res.rooms.find((r) => r.id === defaultRoomId) : undefined;
        const firstAvailable = preferred || res.rooms.find((r) => r.status.toLowerCase() === "available") || res.rooms[0];
        setValue("roomId", firstAvailable.id);
      }
    } catch (err) {
      console.warn("Failed to load rooms:", err);
    } finally {
      setLoadingRooms(false);
    }
  }, [setValue, defaultRoomId]);

  useEffect(() => {
    if (!isOpen) return;
    const dates = getInitialDates();
    reset({
      roomId: defaultRoomId || "",
      checkInDate: defaultCheckInDate || dates.today,
      checkOutDate: defaultCheckOutDate || dates.tomorrow,
      guestsCount: 1,
      guestName: "",
      guestNidNumber: "",
      guestEmail: "",
      guestPhone: "",
      specialRequests: "",
      arrivalTime: "2:00 PM",
      paymentMethod: "Cash",
      paymentStatus: "Paid",
      status: defaultStatus,
      bookingSource: "WalkIn",
      createGuestAccount: true,
    });
    const t = window.setTimeout(() => void loadRooms(), 0);
    return () => window.clearTimeout(t);
  }, [isOpen, defaultStatus, defaultRoomId, defaultCheckInDate, defaultCheckOutDate, loadRooms, reset]);

  const selectedRoom = rooms.find((r) => r.id === roomId);

  const checkInMs = new Date(checkInDate).getTime();
  const checkOutMs = new Date(checkOutDate).getTime();
  const calculatedNights = Math.max(1, Math.round((checkOutMs - checkInMs) / (1000 * 60 * 60 * 24)));
  const calculatedTotal = (selectedRoom?.price || 0) * calculatedNights;

  const onSubmitReservation = async (values: ReservationFormValues) => {
    if (!values.roomId) {
      toast.error("Please select an available room.");
      return;
    }

    if (!values.guestName.trim()) {
      toast.error("Please enter the guest full name.");
      return;
    }

    if (new Date(values.checkOutDate) <= new Date(values.checkInDate)) {
      toast.error("Check-out date must be after check-in date.");
      return;
    }

    try {
      const cleanEmail = values.guestEmail.trim();
      const payload: StaffCreateBookingInput = {
        roomId: values.roomId,
        checkInDate: values.checkInDate,
        checkOutDate: values.checkOutDate,
        guestsCount: Number(values.guestsCount),
        guestName: values.guestName.trim(),
        guestNidNumber: values.guestNidNumber.trim() || undefined,
        guestEmail: cleanEmail,
        guestPhone:
          values.guestPhone.trim() ||
          hotelInfo.fallbackGuestPhone ||
          hotelInfo.phone ||
          DEFAULT_HOTEL_INFO.phone,
        specialRequests: values.specialRequests.trim(),
        arrivalTime: values.arrivalTime.trim(),
        totalPrice: calculatedTotal,
        paymentMethod: values.paymentMethod,
        paymentStatus: values.paymentStatus,
        status: values.status,
        bookingSource: values.bookingSource,
        createGuestAccount: Boolean(cleanEmail) && values.createGuestAccount,
      };

      await createStaffReservation(payload);
      toast.success(
        values.status === "CheckedIn"
          ? `Walk-in Guest ${values.guestName} checked in to Room #${selectedRoom?.roomNumber} successfully!`
          : `Reservation created for ${values.guestName} in Room #${selectedRoom?.roomNumber}!`
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create reservation");
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-2xl sm:max-w-2xl bg-card text-card-foreground rounded-3xl shadow-2xl border border-border overflow-hidden p-0 gap-0 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-border flex items-center justify-between bg-muted/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                Front Office: New Reservation
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Create a walk-in, phone, or manual front desk booking
              </DialogDescription>
            </div>
          </div>

          <button
            onClick={onClose}
            type="button"
            disabled={isSubmitting}
            className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors"
            aria-label="Close reservation dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmitReservation)} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
          {/* Section 1: Guest Information */}
          <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-primary" /> 1. Guest Information
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground mb-1 block">Guest Full Name *</label>
                <Input
                  required
                  placeholder="e.g. Tariqul Islam"
                  {...register("guestName", { required: true })}
                  className="rounded-xl h-9 text-xs md:text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 block">Phone Number *</label>
                <Input
                  required
                  placeholder="+880 1700-123456"
                  {...register("guestPhone", { required: true })}
                  className="rounded-xl h-9 text-xs md:text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 block">NID Number</label>
                <Input
                  placeholder="e.g. 19901234567890"
                  {...register("guestNidNumber")}
                  className="rounded-xl h-9 text-xs md:text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 block">Email Address (Recommended for Guest Portal &amp; Pay Later)</label>
                <Input
                  type="email"
                  placeholder="guest@example.com"
                  {...register("guestEmail")}
                  className="rounded-xl h-9 text-xs md:text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-foreground mb-1 block">Expected Arrival Time (BD AM/PM)</label>
                <Controller
                  name="arrivalTime"
                  control={control}
                  render={({ field }) => (
                    <BdTimePicker
                      value={field.value}
                      onChange={field.onChange}
                      selectClassName="h-9 rounded-xl text-xs"
                    />
                  )}
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/80 px-3 py-2.5">
              <Controller
                name="createGuestAccount"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="walkin-auto-account"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    className="mt-0.5"
                  />
                )}
              />
              <label htmlFor="walkin-auto-account" className="text-[11px] leading-relaxed text-muted-foreground cursor-pointer">
                <span className="font-semibold text-foreground block">Auto-link / Create Guest Portal Account &amp; Email Login</span>
                If email is provided and no account exists, a Guest account is created and welcome credentials are emailed so Pay-Later balances can be settled from <code className="font-mono">/bookings</code> &amp; <code className="font-mono">/profile</code>.
              </label>
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Special Requests / Preferences</label>
              <Textarea
                placeholder="High floor, extra towels, airport transport, quiet room..."
                rows={2}
                {...register("specialRequests")}
                className="rounded-xl text-xs md:text-xs resize-none"
              />
            </div>
          </div>

          {/* Section 2: Room & Stay Dates */}
          <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Bed className="w-3.5 h-3.5 text-primary" /> 2. Room &amp; Stay Period
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-foreground mb-1 block">Check-In Date *</label>
                <Controller
                  name="checkInDate"
                  control={control}
                  render={({ field }) => (
                    <IsoDatePicker
                      value={field.value}
                      onChange={(val) => val && field.onChange(val)}
                      buttonClassName="rounded-xl h-9 text-xs bg-background"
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
                      buttonClassName="rounded-xl h-9 text-xs bg-background"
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
                  className="rounded-xl h-9 text-xs md:text-xs"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Select Room *</label>
              {loadingRooms ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground p-3 border rounded-xl">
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
                      placeholder="Select room"
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                      options={rooms.map((r) => ({
                        value: r.id,
                        label: `Room #${r.roomNumber} — ${r.name} (${r.category}) • ${formatBDT(r.price)}/night • ${r.status}`,
                      }))}
                    />
                  )}
                />
              )}
            </div>

            {selectedRoom && (
              <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-foreground">Room #{selectedRoom.roomNumber} - {selectedRoom.name}</span>
                  <p className="text-[11px] text-muted-foreground">
                    Category: {selectedRoom.category} • Floor {selectedRoom.floor} • Capacity: {selectedRoom.capacity} Guests
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-muted-foreground">{calculatedNights} Night{calculatedNights > 1 ? "s" : ""}</span>
                  <p className="font-bold text-sm text-primary">{formatBDT(calculatedTotal)}</p>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Payment & Initial Status */}
          <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-primary" /> 3. Payment &amp; Check-In Workflow
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="font-semibold text-foreground mb-1 block">Booking Source</label>
                <Controller
                  name="bookingSource"
                  control={control}
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as "WalkIn" | "Phone" | "Corporate")}
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                      options={[
                        { value: "WalkIn", label: "Walk-In" },
                        { value: "Phone", label: "Phone Desk" },
                        { value: "Corporate", label: "Corporate / Group" },
                      ]}
                    />
                  )}
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 block">Payment Method</label>
                <Controller
                  name="paymentMethod"
                  control={control}
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(m) => {
                        field.onChange(m);
                        if (m === "Pay at Hotel") {
                          setValue("paymentStatus", "Pending");
                        }
                      }}
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                      options={[
                        { value: "Cash", label: "Cash (Front Desk)" },
                        { value: "Credit Card", label: "Credit Card (POS Terminal)" },
                        { value: "Debit Card", label: "Debit Card" },
                        { value: "Pay at Hotel", label: "Pay Later (Check-Out / Online)" },
                        { value: "Bank Transfer", label: "Bank Wire / Corporate" },
                      ]}
                    />
                  )}
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 block">Payment Status</label>
                <Controller
                  name="paymentStatus"
                  control={control}
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as "Paid" | "Pending")}
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                      options={[
                        { value: "Paid", label: "Paid / Settled Now" },
                        { value: "Pending", label: "Pay Later (Balance Due)" },
                      ]}
                    />
                  )}
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 block">Initial Status</label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as "Confirmed" | "CheckedIn")}
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                      options={[
                        { value: "Confirmed", label: "Confirmed Reservation" },
                        { value: "CheckedIn", label: "Direct Check-In (In-House Now)" },
                      ]}
                    />
                  )}
                />
              </div>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={isSubmitting || !roomId || !guestName.trim()}
              className="rounded-xl text-xs font-bold gap-1.5 bg-primary text-primary-foreground shadow-xs px-5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Creating Reservation...
                </>
              ) : status === "CheckedIn" ? (
                <>
                  <LogIn className="w-3.5 h-3.5" /> Complete Walk-in Check-In
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Reservation
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
