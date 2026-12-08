"use client";

import { RoleGuard } from "@/providers/role-guard";
import { PMS_ALL_ROLES } from "@/lib/roles";

export default function InventoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard
      allowedRoles={[...PMS_ALL_ROLES]}
      allowedDepartmentScopes={["FrontDesk", "HotelService", "Restaurant", "Finance"]}
    >
      {children}
    </RoleGuard>
  );
}
