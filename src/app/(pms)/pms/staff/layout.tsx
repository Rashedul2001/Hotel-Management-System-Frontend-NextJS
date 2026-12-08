"use client";

import { RoleGuard } from "@/providers/role-guard";
import { PMS_MANAGER_ROLES } from "@/lib/roles";

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={[...PMS_MANAGER_ROLES]}>
      {children}
    </RoleGuard>
  );
}
