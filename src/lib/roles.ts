export const ROLES = {
  SUPER_ADMIN: "SuperAdmin",
  ADMIN: "Admin",
  FRONT_DESK_MANAGER: "FrontDeskManager",
  HOTEL_SERVICE_MANAGER: "HotelServiceManager",
  RESTAURANT_MANAGER: "RestaurantManager",
  FINANCE_MANAGER: "FinanceManager",
  STAFF: "Staff",
  GUEST: "Guest",
  USER: "User",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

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
