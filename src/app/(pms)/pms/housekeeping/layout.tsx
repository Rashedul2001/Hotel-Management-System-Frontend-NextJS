"use client";

import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";

export default function HousekeepingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard
      allowedRoles={[
        ROLES.SUPER_ADMIN,
        ROLES.ADMIN,
        ROLES.HOTEL_SERVICE,
        ROLES.FRONT_DESK,
        ROLES.STAFF,
      ]}
    >
      {children}
    </RoleGuard>
  );
}
