"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  X,
  ArrowRightLeft,
  Loader2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { getRooms, type Room } from "@/lib/admin-rooms-api";
import { reassignRoom, type Reservation } from "@/lib/reservations-api";
import { formatBDT } from "@/lib/dashboard-api";
import { toast } from "sonner";

interface ReassignRoomModalProps {
  reservation: Reservation | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ReassignRoomModal({
  reservation,
  isOpen,
  onClose,
  onSuccess,
}: ReassignRoomModalProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const {
    register,
    control,
    setValue,
    watch,
    reset,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ targetRoomId: string; reason: string }>({
    defaultValues: {
      targetRoomId: "",
      reason: "",
    },
  });

  const targetRoomId = watch("targetRoomId");

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    reset({ targetRoomId: "", reason: "" });

    async function loadRooms() {
      try {
        setLoadingRooms(true);
        const res = await getRooms({ pageSize: 100 });
        if (!active) return;
        const currentCategory = (reservation?.roomCategory || "").toLowerCase();
        const otherRooms = (res.rooms || [])
          .filter((r) => r.id !== reservation?.roomId)
          .sort((a, b) => {
            const aAvail = a.status === "Available" ? 0 : 1;
            const bAvail = b.status === "Available" ? 0 : 1;
            if (aAvail !== bAvail) return aAvail - bAvail;
            const aSameCat = a.category.toLowerCase() === currentCategory ? 0 : 1;
            const bSameCat = b.category.toLowerCase() === currentCategory ? 0 : 1;
            if (aSameCat !== bSameCat) return aSameCat - bSameCat;
            return Number(a.roomNumber) - Number(b.roomNumber);
          });
        setRooms(otherRooms);
        const firstAvailable = otherRooms.find((r) => r.status === "Available");
        if (firstAvailable) {
          setValue("targetRoomId", firstAvailable.id);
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
  }, [isOpen, reservation?.roomId, reservation?.roomCategory, reset, setValue]);

  const targetRoom = rooms.find((r) => r.id === targetRoomId);

  const onSubmitTransfer = async (values: { targetRoomId: string; reason: string }) => {
    if (!reservation) return;
    if (!values.targetRoomId) {
      toast.error("Please select a target room for transfer.");
      return;
    }

    try {
      await reassignRoom(reservation.id, values.targetRoomId, values.reason.trim());
      toast.success(
        `Guest ${reservation.guestName} successfully transferred to Room #${targetRoom?.roomNumber || ""}.`
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to transfer room");
    }
  };

  return (
    <Dialog
      open={Boolean(isOpen && reservation)}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-lg sm:max-w-lg bg-card text-card-foreground rounded-3xl shadow-2xl border border-border overflow-hidden p-0 gap-0 flex flex-col"
      >
        {reservation && (
          <>
            {/* Header */}
            <div className="p-5 border-b border-border flex items-center justify-between bg-muted/40">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-bold text-foreground">Room Transfer</DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    Reassign {reservation.guestName} to another room
                  </DialogDescription>
                </div>
              </div>

              <button
                onClick={onClose}
                type="button"
                disabled={isSubmitting}
                className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors"
                aria-label="Close room transfer dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSubmit(onSubmitTransfer)} className="p-5 sm:p-6 space-y-4 text-xs">
              {/* Current Room Info */}
              <div className="p-3.5 rounded-2xl bg-muted/30 border border-border flex items-center justify-between">
                <div>
                  <span className="text-muted-foreground block text-[11px]">Current Assigned Room</span>
                  <p className="font-bold text-foreground text-sm mt-0.5">
                    Room #{reservation.roomNumber} — {reservation.roomName}
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    Category: {reservation.roomCategory} • {reservation.checkInDate} to {reservation.checkOutDate}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary font-bold text-[11px]">
                  Active
                </span>
              </div>

              {/* New Room Selector */}
              <div>
                <label className="font-semibold text-foreground mb-1 block">
                  Select Destination Room *
                </label>
                {loadingRooms ? (
                  <div className="flex items-center gap-2 p-3 border rounded-xl text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading room options...
                  </div>
                ) : (
                  <Controller
                    name="targetRoomId"
                    control={control}
                    render={({ field }) => (
                      <AppSelect
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select destination room"
                        className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                        options={rooms.map((r) => ({
                          value: r.id,
                          label: `Room #${r.roomNumber} — ${r.name} (${r.category}) • Floor ${r.floor} • ${formatBDT(r.price)}/night • ${r.status}`,
                        }))}
                      />
                    )}
                  />
                )}
              </div>

              {targetRoom && (
                <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-foreground">Room #{targetRoom.roomNumber} - {targetRoom.name}</span>
                    <p className="text-[11px] text-muted-foreground">
                      {targetRoom.category} • Floor {targetRoom.floor} • {targetRoom.capacity} Guests
                    </p>
                  </div>
                  <p className="font-bold text-primary">{formatBDT(targetRoom.price)}/night</p>
                </div>
              )}

              <div>
                <label className="font-semibold text-foreground mb-1 block">
                  Reason for Room Transfer
                </label>
                <Input
                  placeholder="e.g. Guest requested higher floor, AC maintenance, suite upgrade..."
                  {...register("reason")}
                  className="rounded-xl h-9 text-xs md:text-xs"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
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
                  disabled={isSubmitting || !targetRoomId}
                  className="rounded-xl text-xs font-bold gap-1.5 bg-primary text-primary-foreground shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Transferring...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Execute Room Transfer
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
