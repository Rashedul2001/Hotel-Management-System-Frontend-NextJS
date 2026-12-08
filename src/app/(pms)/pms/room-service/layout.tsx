"use client";

import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";

export default function RoomServiceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard
      allowedRoles={[
        ROLES.SUPER_ADMIN,
        ROLES.ADMIN,
        ROLES.RESTAURANT_MANAGER,
        ROLES.STAFF,
      ]}
      allowedDepartmentScopes={["Restaurant"]}
    >
      {children}
    </RoleGuard>
  );
}
