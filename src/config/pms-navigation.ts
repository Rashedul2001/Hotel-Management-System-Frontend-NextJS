import {
  BarChart3,
  BedDouble,
  Bell,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarDays,
  CreditCard,
  Images,
  KeyRound,
  LayoutDashboard,
  Mail,
  Moon,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCog,
  Users,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";

import type { NavGroup } from "@/types/pms-navigation";

export const PMS_NAVIGATION: NavGroup[] = [
  // =========================================================================
  // 1. OVERVIEW
  // =========================================================================
  {
    id: "group-overview",
    heading: "Overview",
    roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Restaurant", "Staff"],
    items: [
      {
        id: "nav-dashboard",
        title: "Dashboard",
        href: "/pms/dashboard",
        icon: LayoutDashboard,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Restaurant", "Staff"],
      },
      {
        id: "nav-calendar",
        title: "Operations Calendar",
        href: "/pms/calendar",
        icon: CalendarDays,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Staff"],
        children: [
          {
            id: "cal-reservations",
            title: "Reservation Calendar",
            href: "/pms/calendar/reservations",
          },
          {
            id: "cal-availability",
            title: "Room Availability",
            href: "/pms/calendar/availability",
          },
          {
            id: "cal-arrivals-departures",
            title: "Arrival & Departure Calendar",
            href: "/pms/calendar/arrivals-departures",
          },
        ],
      },
      {
        id: "nav-notifications",
        title: "Notifications & Tasks",
        href: "/pms/notifications",
        icon: Bell,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Restaurant", "Staff"],
        badge: { label: 10, variant: "destructive" },
        children: [
          {
            id: "task-notifications",
            title: "My Notifications",
            href: "/pms/notifications",
          },
          {
            id: "task-inquiries",
            title: "Guest Inquiries",
            href: "/pms/contact-messages",
          },
          {
            id: "task-assigned",
            title: "Assigned Tasks",
            href: "/pms/tasks/assigned",
            badge: { label: 5, variant: "secondary" },
          },
          {
            id: "task-approvals",
            title: "Pending Approvals",
            href: "/pms/tasks/approvals",
            badge: { label: 2, variant: "warning" },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. FRONT OFFICE
  // =========================================================================
  {
    id: "group-front-office",
    heading: "Front Office",
    roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Staff"],
    items: [
      {
        id: "nav-inquiries",
        title: "Guest Inquiries",
        href: "/pms/contact-messages",
        icon: Mail,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "Staff"],
      },
      {
        id: "nav-reservations",
        title: "Reservations",
        href: "/pms/reservations",
        icon: CalendarCheck,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "Staff"],
        badge: { label: 4, variant: "warning" },
        children: [
          {
            id: "res-all",
            title: "All Reservations",
            href: "/pms/reservations",
          },
          {
            id: "res-new",
            title: "New Reservation",
            href: "/pms/reservations/new",
          },
          {
            id: "res-calendar",
            title: "Reservation Calendar",
            href: "/pms/reservations/calendar",
          },
          {
            id: "res-pending",
            title: "Pending Reservations",
            href: "/pms/reservations/pending",
            badge: { label: 4, variant: "warning" },
          },
          {
            id: "res-confirmed",
            title: "Confirmed Reservations",
            href: "/pms/reservations/confirmed",
          },
          {
            id: "res-checked-in",
            title: "Checked-in Reservations",
            href: "/pms/reservations/checked-in",
          },
          {
            id: "res-checked-out",
            title: "Checked-out Reservations",
            href: "/pms/reservations/checked-out",
          },
          {
            id: "res-cancelled",
            title: "Cancelled Reservations",
            href: "/pms/reservations/cancelled",
          },
          {
            id: "res-no-show",
            title: "No-show Reservations",
            href: "/pms/reservations/no-show",
          },
          {
            id: "res-sources",
            title: "Reservation Sources",
            href: "/pms/reservations/sources",
          },
        ],
      },
      {
        id: "nav-front-desk",
        title: "Front Desk",
        href: "/pms/front-desk",
        icon: KeyRound,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "Staff"],
        children: [
          {
            id: "fd-overview",
            title: "Front Desk Overview",
            href: "/pms/front-desk",
          },
          {
            id: "fd-arrivals",
            title: "Arrivals",
            href: "/pms/front-desk/arrivals",
          },
          {
            id: "fd-departures",
            title: "Departures",
            href: "/pms/front-desk/departures",
          },
          {
            id: "fd-in-house",
            title: "In-house Guests",
            href: "/pms/front-desk/in-house",
          },
          {
            id: "fd-walk-in",
            title: "Walk-in Reservations",
            href: "/pms/front-desk/walk-in",
          },
          {
            id: "fd-check-in",
            title: "Check-in",
            href: "/pms/front-desk/check-in",
          },
          {
            id: "fd-check-out",
            title: "Check-out",
            href: "/pms/front-desk/check-out",
          },
          {
            id: "fd-transfers",
            title: "Room Transfers",
            href: "/pms/front-desk/room-transfers",
          },
          {
            id: "fd-assignments",
            title: "Room Assignments",
            href: "/pms/front-desk/room-assignments",
          },
          {
            id: "fd-cashier",
            title: "Cashier Operations",
            href: "/pms/front-desk/cashier",
          },
        ],
      },
      {
        id: "nav-guests",
        title: "Guests & Customers",
        href: "/pms/guests",
        icon: Users,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "Staff"],
        children: [
          {
            id: "gst-directory",
            title: "Guest Directory",
            href: "/pms/guests",
          },
          {
            id: "gst-profiles",
            title: "Guest Profiles",
            href: "/pms/guests/profiles",
          },
          {
            id: "gst-history",
            title: "Guest History",
            href: "/pms/guests/history",
          },
          {
            id: "gst-vip",
            title: "VIP Guests",
            href: "/pms/guests/vip",
          },
          {
            id: "gst-preferences",
            title: "Guest Preferences",
            href: "/pms/guests/preferences",
          },
          {
            id: "gst-feedback",
            title: "Guest Feedback & Complaints",
            href: "/pms/guests/feedback",
          },
        ],
      },
      {
        id: "nav-rooms",
        title: "Rooms & Rates",
        href: "/pms/rooms",
        icon: BedDouble,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Staff"],
        children: [
          {
            id: "rm-all",
            title: "All Physical Rooms",
            href: "/pms/rooms",
          },
          {
            id: "rm-types",
            title: "Room Types",
            href: "/pms/rooms/types",
          },
          {
            id: "rm-categories",
            title: "Room Categories",
            href: "/pms/rooms/categories",
          },
          {
            id: "rm-status",
            title: "Room Status",
            href: "/pms/rooms/status",
          },
          {
            id: "rm-amenities",
            title: "Room Amenities",
            href: "/pms/rooms/amenities",
          },
          {
            id: "rm-gallery",
            title: "Hotel Gallery",
            href: "/pms/gallery",
          },
          {
            id: "rm-images",
            title: "Room Images",
            href: "/pms/rooms/images",
          },
          {
            id: "rm-pricing",
            title: "Room Pricing",
            href: "/pms/rooms/pricing",
          },
          {
            id: "rm-seasonal",
            title: "Seasonal Rates",
            href: "/pms/rooms/seasonal-rates",
          },
          {
            id: "rm-rate-plans",
            title: "Rate Plans",
            href: "/pms/rooms/rate-plans",
          },
          {
            id: "rm-availability",
            title: "Availability & Restrictions",
            href: "/pms/rooms/availability",
          },
        ],
      },
      {
        id: "nav-billing",
        title: "Guest Billing & Payments",
        href: "/pms/billing",
        icon: CreditCard,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "Staff"],
        children: [
          {
            id: "bil-folios",
            title: "Guest Folios",
            href: "/pms/billing/folios",
          },
          {
            id: "bil-invoices",
            title: "Invoices",
            href: "/pms/billing/invoices",
          },
          {
            id: "bil-transactions",
            title: "Payment Transactions",
            href: "/pms/billing/transactions",
          },
          {
            id: "bil-history",
            title: "Payment History",
            href: "/pms/billing/history",
          },
          {
            id: "bil-refunds",
            title: "Refunds",
            href: "/pms/billing/refunds",
          },
          {
            id: "bil-deposits",
            title: "Deposits",
            href: "/pms/billing/deposits",
          },
          {
            id: "bil-charges",
            title: "Additional Charges",
            href: "/pms/billing/charges",
          },
          {
            id: "bil-outstanding",
            title: "Outstanding Balances",
            href: "/pms/billing/outstanding",
          },
        ],
      },
      {
        id: "nav-night-audit",
        title: "Night Audit",
        href: "/pms/night-audit",
        icon: Moon,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "Staff"],
        children: [
          {
            id: "na-dashboard",
            title: "Night Audit Dashboard",
            href: "/pms/night-audit",
          },
          {
            id: "na-revenue-posting",
            title: "Daily Revenue Posting",
            href: "/pms/night-audit/daily-revenue",
          },
          {
            id: "na-res-reconciliation",
            title: "Reservation Reconciliation",
            href: "/pms/night-audit/reservation-reconciliation",
          },
          {
            id: "na-pay-reconciliation",
            title: "Payment Reconciliation",
            href: "/pms/night-audit/payment-reconciliation",
          },
          {
            id: "na-room-charges",
            title: "Room Charge Posting",
            href: "/pms/night-audit/room-charges",
          },
          {
            id: "na-daily-closing",
            title: "Daily Closing",
            href: "/pms/night-audit/daily-closing",
          },
          {
            id: "na-history",
            title: "Audit History",
            href: "/pms/night-audit/history",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. HOTEL OPERATIONS
  // =========================================================================
  {
    id: "group-operations",
    heading: "Hotel Operations",
    roles: ["SuperAdmin", "Admin", "HotelService", "Restaurant", "FrontDesk", "Staff"],
    items: [
      {
        id: "nav-gallery",
        title: "Hotel Gallery",
        href: "/pms/gallery",
        icon: Images,
        roles: ["SuperAdmin", "Admin", "FrontDesk", "HotelService", "Staff"],
      },
      {
        id: "nav-housekeeping",
        title: "Housekeeping",
        href: "/pms/housekeeping",
        icon: Sparkles,
        roles: ["SuperAdmin", "Admin", "HotelService", "Staff"],
        children: [
          {
            id: "hk-dashboard",
            title: "Housekeeping Dashboard",
            href: "/pms/housekeeping",
          },
          {
            id: "hk-tasks",
            title: "Cleaning Tasks",
            href: "/pms/housekeeping/tasks",
          },
          {
            id: "hk-schedule",
            title: "Room Cleaning Schedule",
            href: "/pms/housekeeping/schedule",
          },
          {
            id: "hk-inspection",
            title: "Room Inspection",
            href: "/pms/housekeeping/inspections",
          },
          {
            id: "hk-dirty",
            title: "Dirty Rooms",
            href: "/pms/housekeeping/dirty",
          },
          {
            id: "hk-clean",
            title: "Clean Rooms",
            href: "/pms/housekeeping/clean",
          },
          {
            id: "hk-oos",
            title: "Out-of-Service Rooms",
            href: "/pms/housekeeping/out-of-service",
          },
          {
            id: "hk-lost-found",
            title: "Lost & Found",
            href: "/pms/housekeeping/lost-and-found",
          },
          {
            id: "hk-linen",
            title: "Linen Management",
            href: "/pms/housekeeping/linen",
          },
          {
            id: "hk-reports",
            title: "Housekeeping Reports",
            href: "/pms/housekeeping/reports",
          },
        ],
      },
      {
        id: "nav-maintenance",
        title: "Maintenance",
        href: "/pms/maintenance",
        icon: Wrench,
        roles: ["SuperAdmin", "Admin", "HotelService", "Staff"],
        badge: { label: 3, variant: "destructive" },
        children: [
          {
            id: "mnt-dashboard",
            title: "Maintenance Dashboard",
            href: "/pms/maintenance",
          },
          {
            id: "mnt-requests",
            title: "Maintenance Requests",
            href: "/pms/maintenance/requests",
            badge: { label: 3, variant: "destructive" },
          },
          {
            id: "mnt-work-orders",
            title: "Work Orders",
            href: "/pms/maintenance/work-orders",
          },
          {
            id: "mnt-preventive",
            title: "Preventive Maintenance",
            href: "/pms/maintenance/preventive",
          },
          {
            id: "mnt-equipment",
            title: "Equipment Management",
            href: "/pms/maintenance/equipment",
          },
          {
            id: "mnt-schedule",
            title: "Maintenance Schedule",
            href: "/pms/maintenance/schedule",
          },
          {
            id: "mnt-history",
            title: "Maintenance History",
            href: "/pms/maintenance/history",
          },
          {
            id: "mnt-reports",
            title: "Maintenance Reports",
            href: "/pms/maintenance/reports",
          },
        ],
      },
      {
        id: "nav-room-service",
        title: "Restaurant & Room Service",
        href: "/pms/room-service",
        icon: UtensilsCrossed,
        roles: ["SuperAdmin", "Admin", "Restaurant", "Staff"],
        children: [
          {
            id: "rs-requests",
            title: "Room Service Requests",
            href: "/pms/room-service/requests",
          },
          {
            id: "rs-orders",
            title: "Service Orders",
            href: "/pms/room-service/orders",
          },
          {
            id: "rs-menu",
            title: "Service Menu",
            href: "/pms/room-service/menu",
          },
          {
            id: "rs-fnb",
            title: "Food & Beverage Services",
            href: "/pms/room-service/fnb",
          },
          {
            id: "rs-status",
            title: "Order Status",
            href: "/pms/room-service/status",
          },
          {
            id: "rs-charges",
            title: "Service Charges",
            href: "/pms/room-service/charges",
          },
          {
            id: "rs-history",
            title: "Service History",
            href: "/pms/room-service/history",
          },
          {
            id: "rs-reports",
            title: "Service Reports",
            href: "/pms/room-service/reports",
          },
        ],
      },
      {
        id: "nav-inventory",
        title: "Inventory & Procurement",
        href: "/pms/inventory",
        icon: Boxes,
        roles: ["SuperAdmin", "Admin", "HotelService", "Staff"],
        children: [
          {
            id: "inv-dashboard",
            title: "Inventory Dashboard",
            href: "/pms/inventory",
          },
          {
            id: "inv-stock",
            title: "Stock Overview",
            href: "/pms/inventory/stock",
          },
          {
            id: "inv-products",
            title: "Products & Items",
            href: "/pms/inventory/products",
          },
          {
            id: "inv-categories",
            title: "Product Categories",
            href: "/pms/inventory/categories",
          },
          {
            id: "inv-uom",
            title: "Units of Measurement",
            href: "/pms/inventory/units",
          },
          {
            id: "inv-movements",
            title: "Stock Movements",
            href: "/pms/inventory/movements",
          },
          {
            id: "inv-adjustments",
            title: "Stock Adjustments",
            href: "/pms/inventory/adjustments",
          },
          {
            id: "inv-transfers",
            title: "Stock Transfers",
            href: "/pms/inventory/transfers",
          },
          {
            id: "inv-suppliers",
            title: "Suppliers",
            href: "/pms/inventory/suppliers",
          },
          {
            id: "inv-purchase-requests",
            title: "Purchase Requests",
            href: "/pms/inventory/purchase-requests",
          },
          {
            id: "inv-purchase-orders",
            title: "Purchase Orders",
            href: "/pms/inventory/purchase-orders",
          },
          {
            id: "inv-receiving",
            title: "Goods Receiving",
            href: "/pms/inventory/goods-receiving",
          },
          {
            id: "inv-requisitions",
            title: "Stock Requisitions",
            href: "/pms/inventory/requisitions",
          },
          {
            id: "inv-low-stock",
            title: "Low Stock Alerts",
            href: "/pms/inventory/low-stock",
            badge: { label: 2, variant: "warning" },
          },
          {
            id: "inv-reports",
            title: "Inventory Reports",
            href: "/pms/inventory/reports",
          },
        ],
      },
      {
        id: "nav-facilities",
        title: "Facilities & Services",
        href: "/pms/facilities",
        icon: Building2,
        roles: ["SuperAdmin", "Admin", "HotelService", "FrontDesk", "Staff"],
        children: [
          {
            id: "fac-overview",
            title: "Hotel Facilities",
            href: "/pms/facilities",
          },
          {
            id: "fac-catalog",
            title: "Service Catalog",
            href: "/pms/facilities/catalog",
          },
          {
            id: "fac-requests",
            title: "Guest Service Requests",
            href: "/pms/facilities/requests",
          },
          {
            id: "fac-reservations",
            title: "Facility Reservations",
            href: "/pms/facilities/reservations",
          },
          {
            id: "fac-assignments",
            title: "Service Assignments",
            href: "/pms/facilities/assignments",
          },
          {
            id: "fac-history",
            title: "Service History",
            href: "/pms/facilities/history",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. BUSINESS & FINANCE
  // =========================================================================
  {
    id: "group-finance",
    heading: "Business & Finance",
    roles: ["SuperAdmin", "Admin"],
    items: [
      {
        id: "nav-finance",
        title: "Finance & Accounting",
        href: "/pms/finance",
        icon: ReceiptText,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "fin-dashboard",
            title: "Finance Dashboard",
            href: "/pms/finance",
          },
          {
            id: "fin-coa",
            title: "Chart of Accounts",
            href: "/pms/finance/chart-of-accounts",
          },
          {
            id: "fin-gl",
            title: "General Ledger",
            href: "/pms/finance/general-ledger",
          },
          {
            id: "fin-journal",
            title: "Journal Entries",
            href: "/pms/finance/journal-entries",
          },
          {
            id: "fin-ar",
            title: "Accounts Receivable",
            href: "/pms/finance/receivable",
          },
          {
            id: "fin-ap",
            title: "Accounts Payable",
            href: "/pms/finance/payable",
          },
          {
            id: "fin-income",
            title: "Income Management",
            href: "/pms/finance/income",
          },
          {
            id: "fin-expenses",
            title: "Expense Management",
            href: "/pms/finance/expenses",
          },
          {
            id: "fin-cash-bank",
            title: "Cash & Bank Accounts",
            href: "/pms/finance/cash-bank",
          },
          {
            id: "fin-reconciliation",
            title: "Bank Reconciliation",
            href: "/pms/finance/bank-reconciliation",
          },
          {
            id: "fin-tax",
            title: "Tax Management",
            href: "/pms/finance/tax",
          },
          {
            id: "fin-periods",
            title: "Financial Periods",
            href: "/pms/finance/periods",
          },
          {
            id: "fin-statements",
            title: "Financial Statements",
            href: "/pms/finance/statements",
          },
          {
            id: "fin-budget",
            title: "Budget Management",
            href: "/pms/finance/budget",
          },
        ],
      },
      {
        id: "nav-revenue",
        title: "Revenue Management",
        href: "/pms/revenue",
        icon: TrendingUp,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "rev-dashboard",
            title: "Revenue Dashboard",
            href: "/pms/revenue",
          },
          {
            id: "rev-rooms",
            title: "Room Revenue",
            href: "/pms/revenue/room-revenue",
          },
          {
            id: "rev-service",
            title: "Service Revenue",
            href: "/pms/revenue/service-revenue",
          },
          {
            id: "rev-department",
            title: "Revenue by Department",
            href: "/pms/revenue/department-revenue",
          },
          {
            id: "rev-occupancy",
            title: "Occupancy Analysis",
            href: "/pms/revenue/occupancy",
          },
          {
            id: "rev-adr",
            title: "Average Daily Rate (ADR)",
            href: "/pms/revenue/adr",
          },
          {
            id: "rev-revpar",
            title: "Revenue Per Available Room (RevPAR)",
            href: "/pms/revenue/revpar",
          },
          {
            id: "rev-performance",
            title: "Rate Performance",
            href: "/pms/revenue/rate-performance",
          },
          {
            id: "rev-forecasting",
            title: "Revenue Forecasting",
            href: "/pms/revenue/forecasting",
          },
        ],
      },
      {
        id: "nav-reports",
        title: "Reports & Analytics",
        href: "/pms/reports",
        icon: BarChart3,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "rep-daily",
            title: "Daily Operations Report",
            href: "/pms/reports/daily-operations",
          },
          {
            id: "rep-reservations",
            title: "Reservation Reports",
            href: "/pms/reports/reservations",
          },
          {
            id: "rep-occupancy",
            title: "Occupancy Reports",
            href: "/pms/reports/occupancy",
          },
          {
            id: "rep-guests",
            title: "Guest Reports",
            href: "/pms/reports/guests",
          },
          {
            id: "rep-room-performance",
            title: "Room Performance",
            href: "/pms/reports/room-performance",
          },
          {
            id: "rep-housekeeping",
            title: "Housekeeping Reports",
            href: "/pms/reports/housekeeping",
          },
          {
            id: "rep-maintenance",
            title: "Maintenance Reports",
            href: "/pms/reports/maintenance",
          },
          {
            id: "rep-inventory",
            title: "Inventory Reports",
            href: "/pms/reports/inventory",
          },
          {
            id: "rep-financial",
            title: "Financial Reports",
            href: "/pms/reports/financial",
          },
          {
            id: "rep-staff",
            title: "Staff Reports",
            href: "/pms/reports/staff",
          },
          {
            id: "rep-custom",
            title: "Custom Reports",
            href: "/pms/reports/custom",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. PEOPLE MANAGEMENT
  // =========================================================================
  {
    id: "group-people",
    heading: "People Management",
    roles: ["SuperAdmin", "Admin"],
    items: [
      {
        id: "nav-staff",
        title: "Staff & Departments",
        href: "/pms/staff",
        icon: UserCog,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "stf-directory",
            title: "Staff Directory",
            href: "/pms/staff",
          },
          {
            id: "stf-profiles",
            title: "Employee Profiles",
            href: "/pms/staff/profiles",
          },
          {
            id: "stf-departments",
            title: "Departments",
            href: "/pms/staff/departments",
          },
          {
            id: "stf-designations",
            title: "Designations / Job Titles",
            href: "/pms/staff/designations",
          },
          {
            id: "stf-assignments",
            title: "Staff Assignments",
            href: "/pms/staff/assignments",
          },
          {
            id: "stf-status",
            title: "Employment Status",
            href: "/pms/staff/employment-status",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 6. SYSTEM ADMINISTRATION
  // =========================================================================
  {
    id: "group-system",
    heading: "System Administration",
    roles: ["SuperAdmin", "Admin"],
    items: [
      {
        id: "nav-users-roles",
        title: "Users & Roles",
        href: "/pms/users",
        icon: ShieldCheck,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "usr-management",
            title: "User Management",
            href: "/pms/users",
          },
          {
            id: "usr-roles",
            title: "Role Management",
            href: "/pms/users/roles",
          },
          {
            id: "usr-departments",
            title: "Department Assignments",
            href: "/pms/users/departments",
          },
          {
            id: "usr-role-assignments",
            title: "User Role Assignments",
            href: "/pms/users/assignments",
          },
          {
            id: "usr-policies",
            title: "Access Control Policies",
            href: "/pms/users/policies",
          },
        ],
      },
      {
        id: "nav-configuration",
        title: "System Configuration",
        href: "/pms/settings",
        icon: Settings,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "cfg-hotel-info",
            title: "Hotel Information",
            href: "/pms/settings/hotel-info",
          },
          {
            id: "cfg-gallery",
            title: "Gallery Management",
            href: "/pms/gallery",
          },
          {
            id: "cfg-property",
            title: "Property Configuration",
            href: "/pms/settings/property",
          },
          {
            id: "cfg-general",
            title: "General Settings",
            href: "/pms/settings",
          },
          {
            id: "cfg-booking",
            title: "Booking Settings",
            href: "/pms/settings/booking",
          },
          {
            id: "cfg-payment-gateway",
            title: "Payment Gateway Settings",
            href: "/pms/settings/payments",
          },
          {
            id: "cfg-tax-service",
            title: "Tax & Service Charge Settings",
            href: "/pms/settings/tax-service-charge",
          },
          {
            id: "cfg-notifications",
            title: "Notification Settings",
            href: "/pms/settings/notifications",
          },
          {
            id: "cfg-email",
            title: "Email Settings",
            href: "/pms/settings/email",
          },
          {
            id: "cfg-documents",
            title: "Document & Invoice Settings",
            href: "/pms/settings/documents",
          },
          {
            id: "cfg-integrations",
            title: "Integration Settings",
            href: "/pms/settings/integrations",
          },
        ],
      },
      {
        id: "nav-audit-logs",
        title: "Audit Logs",
        href: "/pms/audit-logs",
        icon: ShieldAlert,
        roles: ["SuperAdmin", "Admin"],
        children: [
          {
            id: "aud-user-activity",
            title: "User Activity",
            href: "/pms/audit-logs",
          },
          {
            id: "aud-reservations",
            title: "Reservation Changes",
            href: "/pms/audit-logs/reservations",
          },
          {
            id: "aud-payments",
            title: "Payment Activity",
            href: "/pms/audit-logs/payments",
          },
          {
            id: "aud-financial",
            title: "Financial Changes",
            href: "/pms/audit-logs/financial",
          },
          {
            id: "aud-roles",
            title: "Role & Access Changes",
            href: "/pms/audit-logs/roles",
          },
          {
            id: "aud-events",
            title: "System Events",
            href: "/pms/audit-logs/events",
          },
          {
            id: "aud-Backend-Logs",
            title: "Backend Logs",
            href: "/pms/audit-logs/system-logs",
          },
          {
            id: "aud-Frontend-Logs",
            title: "Client Errors",
            href: "/pms/audit-logs/client-errors",
          },
        ],
      },
    ],
  },
];
