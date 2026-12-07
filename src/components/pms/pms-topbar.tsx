"use client";


import { useSyncExternalStore, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Settings,
  Sun,
  User,
  Home,
} from "lucide-react";
import { PMSTopbarSearch } from "./pms-topbar-search";
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  type NotificationItem,
} from "@/lib/notifications-api";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/providers/AuthContext";
import { getDefaultPmsHomeRoute, isAdminRole } from "@/lib/role-utils";
import { useSidebar } from "./sidebar-context";
import { PMS_NAVIGATION } from "@/config/pms-navigation";
import { getHotelInfo, type HotelInfoResponse } from "@/lib/settings-api";
import { DEFAULT_HOTEL_INFO } from "@/lib/public-hotel-api";
import { cn } from "@/lib/utils";

function emptySubscribe() {
  return () => {};
}

export function PMSTopbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toggleMobileOpen, toggleCollapse } = useSidebar();

  // Hydration-safe client-mounted check without cascading effect render
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [hotelInfo, setHotelInfo] = useState<HotelInfoResponse>(DEFAULT_HOTEL_INFO);

  const loadNotifications = async () => {
    try {
      const [list, count] = await Promise.all([
        getNotifications("staff", "all"),
        getUnreadNotificationCount("staff"),
      ]);
      setNotifications(list.slice(0, 6));
      setUnreadCount(count);
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void loadNotifications();
    }, 0);
    const loadHotel = () => {
      getHotelInfo()
        .then((info) => setHotelInfo(info))
        .catch(() => {});
    };
    loadHotel();
    const interval = setInterval(loadNotifications, 20000);
    const handleRefresh = () => {
      void loadNotifications();
    };
    window.addEventListener("velora:notification", handleRefresh);
    window.addEventListener("velora:notifications-updated", handleRefresh);
    window.addEventListener("velora:hotel-info-updated", loadHotel);
    return () => {
      window.clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener("velora:notification", handleRefresh);
      window.removeEventListener("velora:notifications-updated", handleRefresh);
      window.removeEventListener("velora:hotel-info-updated", loadHotel);
    };
  }, [pathname]);

  // Compute breadcrumbs from current route using longest-prefix matching
  const getBreadcrumbs = () => {
    if (!pathname || pathname === "/pms" || pathname === "/pms/dashboard") {
      return [{ title: "Overview" }, { title: "Dashboard" }];
    }

    const extraRoutes: Array<{ href: string; trail: { title: string }[] }> = [
      { href: "/pms/rooms/rate-plans", trail: [{ title: "Operations" }, { title: "Rooms & Rates" }, { title: "Rate Plans & Offers" }] },
      { href: "/pms/front-desk/walk-in", trail: [{ title: "Operations" }, { title: "Front Desk & Reservations" }, { title: "Walk-In Check-In" }] },
      { href: "/pms/front-desk/room-assignments", trail: [{ title: "Operations" }, { title: "Front Desk & Reservations" }, { title: "Room Assignments" }] },
      { href: "/pms/maintenance/requests", trail: [{ title: "Operations" }, { title: "Maintenance" }, { title: "Open Repair Requests" }] },
      { href: "/pms/housekeeping/tasks", trail: [{ title: "Operations" }, { title: "Housekeeping" }, { title: "Cleaning Task Queue" }] },
    ];

    const candidates: Array<{ href: string; exact: boolean; trail: { title: string }[] }> = extraRoutes.map(
      (r) => ({ href: r.href, exact: pathname === r.href, trail: r.trail })
    );

    for (const group of PMS_NAVIGATION) {
      for (const item of group.items) {
        if (item.href) {
          candidates.push({
            href: item.href,
            exact: pathname === item.href,
            trail: [{ title: group.heading }, { title: item.title }],
          });
        }
        if (item.children) {
          for (const child of item.children) {
            if (child.href) {
              candidates.push({
                href: child.href,
                exact: pathname === child.href,
                trail: [{ title: group.heading }, { title: item.title }, { title: child.title }],
              });
            }
          }
        }
      }
    }

    const exactHit = candidates.find((c) => c.exact);
    if (exactHit) return exactHit.trail;

    const prefixHit = candidates
      .filter((c) => pathname.startsWith(`${c.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
    if (prefixHit) return prefixHit.trail;

    // Fallback breadcrumb
    const segments = pathname.replace(/^\/(pms|admin)\/?/, "").split("/");
    return segments.map((seg) => ({
      title: seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " "),
    }));
  };

  const breadcrumbs = getBreadcrumbs();
  const displayName = user?.fullName || "Hotel Staff";
  const userRole = user?.roles?.[0] || "Staff";

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full shrink-0 items-center justify-between border-b border-border/60 bg-background/90 px-4 backdrop-blur-md">
      {/* Left: Toggles & Breadcrumb */}
      <div className="flex items-center gap-3">
        {/* Mobile menu trigger */}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden text-muted-foreground hover:text-foreground"
          onClick={toggleMobileOpen}
          aria-label="Open sidebar"
        >
          <Menu className="size-5" />
        </Button>

        {/* Desktop sidebar collapse toggle */}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="hidden lg:flex text-muted-foreground hover:text-foreground rounded-xl"
          onClick={toggleCollapse}
          title="Toggle sidebar"
          aria-label="Toggle sidebar collapse"
        >
          <PanelLeft className="size-4.5" />
        </Button>

        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumbs"
          className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link
            href={getDefaultPmsHomeRoute(
              user?.roles ?? [],
              user?.department,
              user?.departmentScope
            )}
            className="font-medium hover:text-foreground transition-colors"
          >
            PMS
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <ChevronRight className="size-3 text-muted-foreground/60 shrink-0" />
              <span
                className={
                  idx === breadcrumbs.length - 1
                    ? "font-semibold text-foreground"
                    : "hover:text-foreground transition-colors"
                }
              >
                {crumb.title}
              </span>
            </div>
          ))}
        </nav>
      </div>

      {/* Center: Global Search */}
      <PMSTopbarSearch />

      {/* Right: Actions, Theme & Profile */}
      <div className="flex items-center gap-2">
        {/* Notifications Icon with Real Database Badge */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon-sm" }),
              "relative rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
            )}
            aria-label="View notifications"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-destructive" />
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-84 p-2 shadow-xl border border-border rounded-2xl">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-bold text-foreground">
                Staff Notifications & Alerts
              </span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-destructive/15 text-destructive px-2 py-0.5 text-[10px] font-bold">
                  {unreadCount} Unread
                </span>
              ) : (
                <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10px] font-medium">
                  All caught up
                </span>
              )}
            </div>
            <DropdownMenuSeparator />
            <div className="space-y-1 py-1 text-xs max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-xs text-muted-foreground">
                  No notifications recorded.
                </div>
              ) : (
                notifications.map((item) => {
                  const isItemRead = item.read || item.isRead;
                  return (
                    <div
                      key={item.id}
                      onClick={async () => {
                        if (!isItemRead) {
                          const ok = await markNotificationAsRead(item.intId || item.id);
                          if (ok) {
                            setUnreadCount((c) => Math.max(0, c - 1));
                            setNotifications((prev) =>
                              prev.map((n) =>
                                n.id === item.id ? { ...n, read: true, isRead: true } : n
                              )
                            );
                            window.dispatchEvent(new Event("velora:notifications-updated"));
                          }
                        }
                        if (item.link) {
                          router.push(item.link);
                        }
                      }}
                      className={`rounded-xl p-2.5 transition-colors cursor-pointer ${
                        !isItemRead
                          ? "bg-primary/5 hover:bg-primary/10 border-l-2 border-primary"
                          : "hover:bg-accent/50 opacity-80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className={`font-bold text-xs truncate ${!isItemRead ? "text-foreground" : "text-muted-foreground"}`}>
                          {item.title}
                        </p>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                        {item.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => router.push("/pms/notifications")}
              className="flex items-center justify-center rounded-xl py-2 text-center text-xs font-semibold text-primary hover:bg-primary/5 cursor-pointer"
            >
              View all notifications &rarr;
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Theme Switcher */}
        {mounted && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="rounded-xl text-muted-foreground hover:text-foreground"
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="size-4 text-amber-400" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>
        )}

        {/* User Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-accent outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            aria-label="User account menu"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold text-xs shadow-xs">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="hidden xl:flex flex-col text-left">
              <span className="truncate text-xs font-semibold text-foreground leading-tight">
                {displayName}
              </span>
              <span className="truncate text-[10px] text-muted-foreground font-medium">
                {userRole}
              </span>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 p-1.5">
            {/* Account Info Header */}
            <div className="px-2 py-1.5 border-b border-border/40 mb-1">
              <p className="text-xs font-semibold text-foreground">
                {displayName}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {user?.email || hotelInfo.supportEmail || hotelInfo.email}
              </p>
              <span className="mt-1 inline-block rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                Role: {userRole}
              </span>
            </div>
            <DropdownMenuItem
              onClick={() => router.push("/profile")}
              className="flex items-center gap-2 cursor-pointer"
            >
              <User className="size-4 text-muted-foreground" />
              <span>My Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => router.push("/")}
              className="flex items-center gap-2 cursor-pointer"
            >
              <Home className="size-4 text-muted-foreground" />
              <span>Homepage</span>
            </DropdownMenuItem>
            {isAdminRole(user?.roles ?? []) && (
              <DropdownMenuItem
                onClick={() => router.push("/pms/settings")}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Settings className="size-4 text-muted-foreground" />
                <span>System Settings</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <LogOut className="size-4" />
              <span>Sign out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
