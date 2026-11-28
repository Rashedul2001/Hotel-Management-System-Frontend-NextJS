import type { LucideIcon } from "lucide-react";

export type BadgeKey =
  | "notificationsTotal"
  | "myNotifications"
  | "guestInquiries"
  | "assignedTasks"
  | "pendingReservations"
  | "openMaintenance"
  | "lowStockInventory"
  | "pendingFundRequests";

export interface NavBadge {
  label: string | number;
  variant?: "default" | "secondary" | "destructive" | "outline" | "warning";
}

export interface NavSubItem {
  id: string;
  title: string;
  href: string;
  roles?: string[];
  departmentScopes?: string[];
  badge?: NavBadge;
  badgeKey?: BadgeKey;
  disabled?: boolean;
}

export interface NavItem {
  id: string;
  title: string;
  href?: string;
  icon: LucideIcon;
  roles?: string[];
  departmentScopes?: string[];
  badge?: NavBadge;
  badgeKey?: BadgeKey;
  disabled?: boolean;
  children?: NavSubItem[];
}

export interface NavGroup {
  id: string;
  heading: string;
  roles?: string[];
  departmentScopes?: string[];
  items: NavItem[];
}
