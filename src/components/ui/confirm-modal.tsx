"use client";

import React from "react";
import { AlertCircle, Trash2, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  itemName?: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  itemName,
  confirmText = "Delete",
  cancelText = "Cancel",
  isDestructive = true,
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl gap-5 sm:max-w-md"
      >
        <div className="flex items-start justify-between gap-4">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${
              isDestructive
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }`}
          >
            {isDestructive ? (
              <Trash2 className="size-5" />
            ) : (
              <AlertCircle className="size-5" />
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="space-y-1.5">
          <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </DialogDescription>
        </div>

        {itemName && (
          <div className="rounded-2xl border border-border/80 bg-muted/40 p-3.5 text-xs text-foreground font-semibold flex items-center gap-2">
            <span className="size-2 rounded-full bg-destructive shrink-0" />
            <span className="truncate">{itemName}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="h-10 rounded-xl border-border px-4 text-xs font-semibold"
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`h-10 rounded-xl px-5 text-xs font-semibold text-white shadow-xs ${
              isDestructive
                ? "bg-destructive hover:bg-destructive/90"
                : "bg-primary hover:bg-primary/90"
            }`}
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin mr-1.5" />}
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
