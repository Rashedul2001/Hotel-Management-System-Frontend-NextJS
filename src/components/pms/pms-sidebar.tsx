"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useSidebar } from "./sidebar-context";
import { SidebarHeader } from "./sidebar-header";
import { SidebarNavigation } from "./sidebar-nav";
import { SidebarFooter } from "./sidebar-footer";
import { cn } from "@/lib/utils";

interface PMSSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  className?: string;
}

export function PMSSidebar({ isOpen, onClose, className }: PMSSidebarProps) {
  const sidebar = useSidebar();

  // If props are passed directly (e.g. from existing AdminShell), use them;
  // otherwise fallback to context state.
  const isMobileOpen = isOpen !== undefined ? isOpen : sidebar.isMobileOpen;
  const handleClose = onClose || sidebar.closeMobile;
  const isCollapsed = sidebar.isCollapsed;

  return (
    <>
      {/* =========================================================
          1. DESKTOP SIDEBAR (lg and above)
          ========================================================= */}
      <aside
        aria-label="Desktop PMS navigation"
        className={cn(
          "hidden lg:flex flex-col shrink-0 h-screen sticky top-0 border-r border-border/60 bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-in-out z-30 select-none",
          isCollapsed ? "w-20" : "w-68",
          className
        )}
      >
        <SidebarHeader />
        <SidebarNavigation />
        <SidebarFooter />
      </aside>

      {/* =========================================================
          2. MOBILE OFF-CANVAS SHEET (< lg)
          ========================================================= */}
      <Sheet
        open={isMobileOpen}
        onOpenChange={(open) => {
          if (!open) handleClose();
        }}
      >
        <SheetContent
          side="left"
          showCloseButton={false}
          className="lg:hidden flex w-76 max-w-[85vw] sm:max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground p-0 gap-0 border-r border-border/60"
        >
          <SheetTitle className="sr-only">Mobile PMS navigation</SheetTitle>
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/60 px-4">
            <SidebarHeader onCloseMobile={handleClose} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
              aria-label="Close navigation"
            >
              <X className="size-5" />
            </Button>
          </div>

          <SidebarNavigation onItemClick={handleClose} />
          <SidebarFooter onCloseMobile={handleClose} />
        </SheetContent>
      </Sheet>
    </>
  );
}
