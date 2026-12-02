"use client";

import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";
import { RoomServiceWorkspace } from "@/components/pms/room-service/room-service-workspace";

export default function PMSRestaurantMenuCatalogPage() {
  return (
    <RoleGuard
      allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RESTAURANT_MANAGER]}
      allowedDepartmentScopes={["Restaurant"]}
    >
      <RoomServiceWorkspace mode="menu" syncRoutes={true} />
    </RoleGuard>
  );
}
