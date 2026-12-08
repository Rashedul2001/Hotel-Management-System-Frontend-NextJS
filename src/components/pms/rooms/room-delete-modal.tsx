"use client";

import React from "react";
import { FaTrash } from "react-icons/fa6";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Room } from "@/types/room";

interface RoomDeleteModalProps {
  room: Room | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function RoomDeleteModal({
  room,
  loading,
  onClose,
  onConfirm,
}: RoomDeleteModalProps) {
  return (
    <Dialog
      open={Boolean(room)}
      onOpenChange={(open) => {
        if (!open && !loading) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md rounded-2xl p-6 gap-0"
      >
        {room && (
          <>
            <div className="flex justify-center items-center bg-destructive/10 rounded-xl w-12 h-12 text-destructive">
              <FaTrash />
            </div>

            <DialogTitle className="mt-5 font-bold text-foreground text-lg">
              Delete Room?
            </DialogTitle>

            <DialogDescription className="mt-2 text-muted-foreground text-sm leading-6">
              You are about to delete{" "}
              <span className="font-semibold text-foreground">
                Room {room.roomNumber} ({room.name})
              </span>
              . This action cannot be undone and will permanently remove room details and photos.
            </DialogDescription>

            <div className="flex sm:flex-row flex-col-reverse sm:justify-end gap-2 mt-6">
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={onClose}
                className="px-5 rounded-xl h-10 font-medium text-sm"
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="destructive"
                disabled={loading}
                onClick={onConfirm}
                className="px-5 rounded-xl h-10 font-semibold text-sm gap-2"
              >
                {loading && (
                  <span className="border-2 border-white border-t-transparent rounded-full w-4 h-4 animate-spin" />
                )}
                Delete Room
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
