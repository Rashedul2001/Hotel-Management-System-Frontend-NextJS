export const ROLES = {
  SUPER_ADMIN: "SuperAdmin",
  ADMIN: "Admin",
  FINANCE_MANAGER: "FinanceManager",
  FRONT_DESK_MANAGER: "FrontDeskManager",
  GUEST: "Guest",
  HOTEL_SERVICE_MANAGER: "HotelServiceManager",
  RESTAURANT_MANAGER: "RestaurantManager",
  STAFF: "Staff",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const SYSTEM_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.FINANCE_MANAGER,
  ROLES.FRONT_DESK_MANAGER,
  ROLES.HOTEL_SERVICE_MANAGER,
  ROLES.RESTAURANT_MANAGER,
  ROLES.STAFF,
  ROLES.GUEST,
] as const;

export const PMS_MANAGER_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.FRONT_DESK_MANAGER,
  ROLES.HOTEL_SERVICE_MANAGER,
  ROLES.RESTAURANT_MANAGER,
  ROLES.FINANCE_MANAGER,
] as const;

export const PMS_ALL_ROLES = [
  ...PMS_MANAGER_ROLES,
  ROLES.STAFF,
] as const;

export const DEPARTMENT_SCOPE_OPTIONS = [
  { value: "FrontDesk", label: "FrontDesk (Reception, Reservations, Concierge)" },
  { value: "Housekeeping", label: "Housekeeping (Rooms, Laundry, Lost & Found)" },
  { value: "Maintenance", label: "Maintenance (Engineering, HVAC, Repairs)" },
  { value: "Restaurant", label: "Restaurant (Dining, Kitchen, Room Service)" },
  { value: "Finance", label: "Finance (Accounting, Payroll, Fund Approvals)" },
  { value: "Management", label: "Management (Executive, Admin, IT)" },
  { value: "General", label: "General (HR / Cross-Department Support)" },
] as const;

export const PMS_STAFF_ROLE_OPTIONS = [
  { value: ROLES.STAFF, label: "Staff (Department Employee)" },
  { value: ROLES.FRONT_DESK_MANAGER, label: "FrontDeskManager" },
  { value: ROLES.HOTEL_SERVICE_MANAGER, label: "HotelServiceManager" },
  { value: ROLES.RESTAURANT_MANAGER, label: "RestaurantManager" },
  { value: ROLES.FINANCE_MANAGER, label: "FinanceManager" },
  { value: ROLES.ADMIN, label: "Admin" },
] as const;
