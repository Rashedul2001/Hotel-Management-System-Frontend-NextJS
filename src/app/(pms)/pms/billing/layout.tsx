"use client";

import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard
      allowedRoles={[
        ROLES.SUPER_ADMIN,
        ROLES.ADMIN,
        ROLES.FRONT_DESK_MANAGER,
        ROLES.FINANCE_MANAGER,
      ]}
    >
      {children}
    </RoleGuard>
  );
}
