"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { PMS_NAVIGATION } from "@/config/pms-navigation";
import { useAuth } from "@/providers/AuthContext";
import { filterAccessibleNavigation } from "@/lib/role-utils";
import { getPmsBadges, type PmsBadges } from "@/lib/notifications-api";
import { useSidebar } from "./sidebar-context";
import { SidebarGroup } from "./sidebar-group";
import type { NavBadge, NavGroup } from "@/types/pms-navigation";

function resolveBadge(
  badgeKey: keyof PmsBadges | undefined,
  badges: PmsBadges | null
): NavBadge | undefined {
  if (!badgeKey || !badges) return undefined;
  const count = badges[badgeKey] ?? 0;
  if (count <= 0) return undefined;

  const variant: NavBadge["variant"] =
    badgeKey === "openMaintenance" || badgeKey === "guestInquiries"
      ? "destructive"
      : badgeKey === "lowStockInventory" ||
          badgeKey === "pendingReservations" ||
          badgeKey === "pendingFundRequests"
        ? "warning"
        : "secondary";

  return { label: count, variant };
}

export function SidebarNavigation({
  onItemClick,
}: {
  onItemClick?: () => void;
}) {
  const { user, isAuthenticated } = useAuth();
  const { searchQuery } = useSidebar();
  const pathname = usePathname();
  const [badges, setBadges] = useState<PmsBadges | null>(null);

  const loadBadges = useCallback(async () => {
    if (!isAuthenticated) return;
    const data = await getPmsBadges();
    setBadges(data);
  }, [isAuthenticated]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadBadges();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadBadges, pathname]);

  useEffect(() => {
    const onRefresh = () => {
      void loadBadges();
    };
    window.addEventListener("velora:notification", onRefresh);
    window.addEventListener("velora:notifications-updated", onRefresh);
    const interval = window.setInterval(onRefresh, 45000);
    return () => {
      window.removeEventListener("velora:notification", onRefresh);
      window.removeEventListener("velora:notifications-updated", onRefresh);
      window.clearInterval(interval);
    };
  }, [loadBadges]);

  const accessibleGroups = useMemo<NavGroup[]>(() => {
    const filtered = filterAccessibleNavigation(
      PMS_NAVIGATION,
      user?.roles ?? [],
      user?.department,
      user?.departmentScope
    );

    return filtered.map((group): NavGroup => ({
      ...group,
      items: group.items.map((item) => ({
        ...item,
        badge: resolveBadge(item.badgeKey, badges) ?? item.badge,
        children: item.children?.map((child) => ({
          ...child,
          badge: resolveBadge(child.badgeKey, badges) ?? child.badge,
        })),
      })),
    }));
  }, [user?.roles, user?.department, user?.departmentScope, badges]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return accessibleGroups;

    return accessibleGroups
      .map((group) => {
        const matchingItems = group.items.filter((item) => {
          const itemMatches = item.title.toLowerCase().includes(q);
          const childMatches = item.children?.some((child) =>
            child.title.toLowerCase().includes(q)
          );
          return itemMatches || childMatches;
        });

        if (matchingItems.length === 0) return null;

        return {
          ...group,
          items: matchingItems,
        };
      })
      .filter((g): g is NavGroup => g !== null);
  }, [accessibleGroups, searchQuery]);

  return (
    <nav
      role="navigation"
      aria-label="Property Management Navigation"
      className="flex-1 overflow-y-auto overflow-x-hidden py-2 scrollbar-thin scrollbar-thumb-border hover:scrollbar-thumb-muted-foreground/30"
    >
      {filteredGroups.length === 0 ? (
        <div className="p-4 text-center text-xs text-muted-foreground">
          No accessible menu items found for your role.
        </div>
      ) : (
        filteredGroups.map((group) => (
          <SidebarGroup
            key={group.id}
            group={group}
            onItemClick={onItemClick}
          />
        ))
      )}
    </nav>
  );
}
