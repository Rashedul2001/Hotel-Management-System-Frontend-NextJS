import {
  LayoutDashboard,
  CalendarDays,
  BedDouble,
  Users,
  Receipt,
  Sparkles,
  Wrench,
  Utensils,
  Package,
  BarChart3,
  UserCog,
  ShieldCheck,
  Settings,
  ClipboardList,
  Bell,
  BadgePercent,
  Wallet,
} from "lucide-react";
import type { NavGroup } from "@/types/pms-navigation";
import { PMS_ALL_ROLES, PMS_MANAGER_ROLES, ROLES } from "@/lib/roles";

export const PMS_NAVIGATION: NavGroup[] = [
  // ==========================================
  // GROUP 1: OVERVIEW
  // ==========================================
  {
    id: "group-overview",
    heading: "Overview",
    items: [
      {
        id: "nav-dashboard",
        title: "Dashboard",
        href: "/pms/dashboard",
        icon: LayoutDashboard,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
      },
      {
        id: "nav-notifications",
        title: "Notifications & Tasks",
        href: "/pms/notifications",
        icon: Bell,
        badgeKey: "notificationsTotal",
        roles: [...PMS_ALL_ROLES],
        children: [
          {
            id: "notif-mine",
            title: "My Notifications",
            href: "/pms/notifications",
            badgeKey: "myNotifications",
            roles: [...PMS_ALL_ROLES],
          },
          {
            id: "notif-inquiries",
            title: "Guest Inquiries",
            href: "/pms/contact-messages",
            badgeKey: "guestInquiries",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER],
          },
          {
            id: "notif-tasks",
            title: "Assigned Tasks",
            href: "/pms/tasks/assigned",
            badgeKey: "assignedTasks",
            roles: [...PMS_ALL_ROLES],
          },
          {
            id: "notif-my-hr",
            title: "My HR & Payslips",
            href: "/pms/my-profile",
            roles: [...PMS_ALL_ROLES],
          },
        ],
      },
    ],
  },

  // ==========================================
  // GROUP 2: FRONT DESK & RESERVATIONS (MERGED)
  // ==========================================
  {
    id: "group-operations",
    heading: "Front Desk & Guest Ops",
    roles: [
      ROLES.SUPER_ADMIN,
      ROLES.ADMIN,
      ROLES.FRONT_DESK_MANAGER,
      ROLES.FINANCE_MANAGER,
      ROLES.STAFF,
    ],
    departmentScopes: ["FrontDesk"],
    items: [
      {
        id: "nav-front-desk",
        title: "Front Desk & Reservations",
        href: "/pms/front-desk",
        icon: CalendarDays,
        badgeKey: "pendingReservations",
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
        departmentScopes: ["FrontDesk"],
        children: [
          {
            id: "fd-dashboard",
            title: "Front Desk Dashboard",
            href: "/pms/front-desk",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "res-all",
            title: "All Reservations",
            href: "/pms/reservations",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "res-calendar",
            title: "Reservation Calendar",
            href: "/pms/reservations/calendar",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "fd-arrivals",
            title: "Arrivals & Check-in",
            href: "/pms/front-desk/arrivals",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "fd-departures",
            title: "Departures & Check-out",
            href: "/pms/front-desk/departures",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "fd-inhouse",
            title: "In-House Guests",
            href: "/pms/front-desk/in-house",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "res-rooms-readonly",
            title: "Rooms Overview (View)",
            href: "/pms/reservations/rooms",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.STAFF],
            departmentScopes: ["FrontDesk"],
          },
          {
            id: "fd-cashier",
            title: "Cashier Operations",
            href: "/pms/front-desk/cashier",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER],
          },
        ],
      },
      {
        id: "nav-guests",
        title: "Guests",
        href: "/pms/guests",
        icon: Users,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER],
        children: [
          { id: "guests-all", title: "Guest Directory", href: "/pms/guests" },
          { id: "guests-vip", title: "VIP & Loyalty", href: "/pms/guests/vip" },
          { id: "guests-feedback", title: "Feedback & Reviews", href: "/pms/guests/feedback" },
        ],
      },
      {
        id: "nav-billing",
        title: "Guest Billing & Folios",
        href: "/pms/billing",
        icon: Receipt,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FRONT_DESK_MANAGER, ROLES.FINANCE_MANAGER],
        children: [
          { id: "bill-folios", title: "Guest Folios & Invoices", href: "/pms/billing" },
          { id: "bill-txns", title: "Transactions & Refunds", href: "/pms/billing/transactions" },
          { id: "bill-balances", title: "Outstanding Balances", href: "/pms/billing/outstanding" },
        ],
      },
    ],
  },

  // ==========================================
  // GROUP 3: PROPERTY, HOUSEKEEPING & DINING
  // ==========================================
  {
    id: "group-property",
    heading: "Rooms, Services & Dining",
    items: [
      {
        id: "nav-rooms",
        title: "Rooms & Rates",
        href: "/pms/rooms",
        icon: BedDouble,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
        children: [
          { id: "rooms-all", title: "All Physical Rooms", href: "/pms/rooms" },
          { id: "rooms-types", title: "Room Types & Categories", href: "/pms/rooms/types" },
          { id: "rooms-status", title: "Room Status", href: "/pms/rooms/status" },
          { id: "rooms-amenities", title: "Amenities", href: "/pms/rooms/amenities" },
          { id: "rooms-gallery", title: "Hotel Gallery", href: "/pms/gallery" },
          { id: "rooms-pricing", title: "Pricing & Rate Plans", href: "/pms/rooms/pricing" },
        ],
      },
      {
        id: "nav-housekeeping",
        title: "Housekeeping",
        href: "/pms/housekeeping",
        icon: Sparkles,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
        departmentScopes: ["Housekeeping", "HotelService"],
        children: [
          {
            id: "hk-dashboard",
            title: "Housekeeping Dashboard",
            href: "/pms/housekeeping",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
            departmentScopes: ["Housekeeping", "HotelService"],
          },
          {
            id: "hk-requests",
            title: "Guest Requests",
            href: "/pms/housekeeping/guest-requests",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
            departmentScopes: ["Housekeeping", "HotelService"],
          },
          {
            id: "hk-lost-found",
            title: "Lost & Found",
            href: "/pms/housekeeping/lost-and-found",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
            departmentScopes: ["Housekeeping", "HotelService"],
          },
        ],
      },
      {
        id: "nav-maintenance",
        title: "Maintenance",
        href: "/pms/maintenance",
        icon: Wrench,
        badgeKey: "openMaintenance",
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
        departmentScopes: ["Maintenance", "HotelService"],
        children: [
          {
            id: "mnt-dashboard",
            title: "Maintenance Dashboard",
            href: "/pms/maintenance",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
            departmentScopes: ["Maintenance", "HotelService"],
          },
          {
            id: "mnt-orders",
            title: "Work Orders & Requests",
            href: "/pms/maintenance/work-orders",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HOTEL_SERVICE_MANAGER, ROLES.STAFF],
            departmentScopes: ["Maintenance", "HotelService"],
          },
        ],
      },
      {
        id: "nav-restaurant",
        title: "Restaurant",
        href: "/pms/room-service",
        icon: Utensils,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RESTAURANT_MANAGER, ROLES.STAFF],
        departmentScopes: ["Restaurant"],
        children: [
          {
            id: "rest-dashboard",
            title: "Restaurant Dashboard",
            href: "/pms/room-service",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RESTAURANT_MANAGER, ROLES.STAFF],
            departmentScopes: ["Restaurant"],
          },
          {
            id: "rest-orders",
            title: "Room Service Requests",
            href: "/pms/room-service/orders",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RESTAURANT_MANAGER, ROLES.STAFF],
            departmentScopes: ["Restaurant"],
          },
          {
            id: "rest-menu",
            title: "Menu Catalog & F&B",
            href: "/pms/room-service/menu",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RESTAURANT_MANAGER],
          },
        ],
      },
    ],
  },

  // ==========================================
  // GROUP 4: INVENTORY, FINANCE & ANALYTICS
  // ==========================================
  {
    id: "group-finance",
    heading: "Inventory, Finance & Analytics",
    roles: [...PMS_ALL_ROLES],
    items: [
      {
        id: "nav-inventory",
        title: "Inventory",
        href: "/pms/inventory",
        icon: Package,
        badgeKey: "lowStockInventory",
        roles: [...PMS_ALL_ROLES],
        departmentScopes: ["FrontDesk", "HotelService", "Restaurant", "Finance"],
        children: [
          {
            id: "inv-items",
            title: "Department Inventory",
            href: "/pms/inventory",
            badgeKey: "lowStockInventory",
            roles: [...PMS_ALL_ROLES],
            departmentScopes: ["FrontDesk", "HotelService", "Restaurant", "Finance"],
          },
          {
            id: "inv-movements",
            title: "Stock Movements",
            href: "/pms/inventory/movements",
            roles: [...PMS_ALL_ROLES],
            departmentScopes: ["FrontDesk", "HotelService", "Restaurant", "Finance"],
          },
        ],
      },
      {
        id: "nav-finance",
        title: "Finance",
        href: "/pms/finance",
        icon: Wallet,
        roles: [...PMS_MANAGER_ROLES],
        children: [
          {
            id: "fin-dashboard",
            title: "Finance Dashboard",
            href: "/pms/finance",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER],
          },
          {
            id: "fin-transactions",
            title: "Income & Expenses",
            href: "/pms/finance/transactions",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER],
          },
          {
            id: "fin-fund-requests",
            title: "Fund Requests",
            href: "/pms/finance/fund-requests",
            badgeKey: "pendingFundRequests",
            roles: [...PMS_MANAGER_ROLES],
          },
          {
            id: "fin-payroll",
            title: "Staff Payroll",
            href: "/pms/finance/payroll",
            roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER],
          },
        ],
      },
      {
        id: "nav-revenue",
        title: "Revenue & Reports",
        href: "/pms/revenue",
        icon: BarChart3,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER],
        children: [
          { id: "rev-summary", title: "Revenue Summary", href: "/pms/revenue" },
          { id: "rev-reports", title: "Operations & Financial Reports", href: "/pms/reports" },
        ],
      },
    ],
  },

  // ==========================================
  // GROUP 5: MARKETING, STAFF & ADMINISTRATION
  // ==========================================
  {
    id: "group-admin",
    heading: "Marketing & Administration",
    roles: [...PMS_MANAGER_ROLES],
    items: [
      {
        id: "nav-offers",
        title: "Promotional Offers",
        href: "/pms/offers",
        icon: BadgePercent,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
      },
      {
        id: "nav-staff",
        title: "Staff & Departments",
        href: "/pms/staff",
        icon: UserCog,
        roles: [...PMS_MANAGER_ROLES],
        children: [
          { id: "staff-all", title: "Staff Directory", href: "/pms/staff", roles: [...PMS_MANAGER_ROLES] },
          { id: "staff-profiles", title: "Employee Profiles", href: "/pms/staff/profiles", roles: [...PMS_MANAGER_ROLES] },
          { id: "staff-shifts", title: "Shift Schedule Board", href: "/pms/staff/assignments", roles: [...PMS_MANAGER_ROLES] },
          { id: "staff-dept", title: "Departments", href: "/pms/staff/departments", roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
          { id: "staff-desig", title: "Designations", href: "/pms/staff/designations", roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
          { id: "staff-status", title: "Employment Lifecycle", href: "/pms/staff/employment-status", roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
        ],
      },
      {
        id: "nav-users",
        title: "Users & Roles",
        href: "/pms/users",
        icon: ShieldCheck,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
        children: [
          { id: "usr-all", title: "All Users", href: "/pms/users" },
          { id: "usr-depts", title: "User Department Sync", href: "/pms/users/departments" },
          { id: "usr-assign", title: "Role Assignment Matrix", href: "/pms/users/assignments" },
          { id: "usr-roles", title: "System Roles", href: "/pms/users/roles" },
        ],
      },
      {
        id: "nav-settings",
        title: "System Configuration",
        href: "/pms/settings",
        icon: Settings,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
        children: [
          { id: "set-hero", title: "Hero Section Management", href: "/pms/settings/hero" },
          { id: "set-hotel", title: "Hotel Information", href: "/pms/settings/hotel-info" },
          { id: "set-contacts", title: "Departments, Contacts & Social", href: "/pms/settings/contacts" },
          { id: "set-knowledge", title: "FAQ, Policies & Terms", href: "/pms/settings/knowledge-base" },
          { id: "set-templates", title: "See Templates", href: "/pms/settings/templates" },
        ],
      },
      {
        id: "nav-audit",
        title: "Audit & System Logs",
        href: "/pms/audit-logs",
        icon: ClipboardList,
        roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
        children: [
          { id: "aud-all", title: "Audit Logs", href: "/pms/audit-logs" },
          { id: "aud-client", title: "Client Errors", href: "/pms/audit-logs/client-errors" },
        ],
      },
    ],
  },
];
