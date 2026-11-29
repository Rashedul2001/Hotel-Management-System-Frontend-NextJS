import { DashboardContent } from "@/components/pms/dashboard/dashboard-content";
import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";

export const metadata = {
  title: "Dashboard · Hotel Velora PMS",
  description:
    "Real-time property management command center for Hotel Velora. Monitor room inventory, check-in velocity, housekeeping, and revenue analytics.",
};

export default function PMSDashboardPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
      <DashboardContent />
    </RoleGuard>
  );
}
