"use client";

import { RoleGuard } from "@/providers/role-guard";
import { PMS_ALL_ROLES } from "@/lib/roles";

export default function TasksLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowedRoles={[...PMS_ALL_ROLES]}>{children}</RoleGuard>;
}
