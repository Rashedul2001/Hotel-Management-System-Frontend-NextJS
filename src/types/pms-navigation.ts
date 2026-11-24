import type { LucideIcon } from "lucide-react";

export interface NavBadge {
  label: string | number;
  variant?: "default" | "secondary" | "destructive" | "outline" | "warning";
}

export interface NavSubItem {
  id: string;
  title: string;
  href: string;
  roles?: string[];
  badge?: NavBadge;
  disabled?: boolean;
}

export interface NavItem {
  id: string;
  title: string;
  href?: string;
  icon: LucideIcon;
  roles?: string[];
  badge?: NavBadge;
  disabled?: boolean;
  children?: NavSubItem[];
}

export interface NavGroup {
  id: string;
  heading: string;
  roles?: string[];
  items: NavItem[];
}
