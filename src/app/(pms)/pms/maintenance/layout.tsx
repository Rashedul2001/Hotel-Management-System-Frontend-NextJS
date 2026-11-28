"use client";

import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";

export default function MaintenanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard
      allowedRoles={[
        ROLES.SUPER_ADMIN,
        ROLES.ADMIN,
        ROLES.HOTEL_SERVICE_MANAGER,
        ROLES.STAFF,
      ]}
      allowedDepartmentScopes={["Maintenance", "HotelService"]}
    >
      {children}
    </RoleGuard>
  );
}
