export const ROLES = {
  SUPER_ADMIN: "SuperAdmin",
  ADMIN: "Admin",
  FRONT_DESK: "FrontDesk",
  HOTEL_SERVICE: "HotelService",
  RESTAURANT: "Restaurant",
  GUEST: "Guest",
  // Backward compatibility
  STAFF: "Staff",
  USER: "User",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];
