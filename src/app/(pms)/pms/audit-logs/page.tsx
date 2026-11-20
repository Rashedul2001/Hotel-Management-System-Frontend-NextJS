import { AuditLogsView } from "@/components/pms/audit-logs/audit-logs-view";

export const metadata = {
  title: "Audit Logs & Activity Trail | PMS Hotel Velora",
  description: "Data-driven audit tracking and security log exploration.",
};

export default function AuditLogsPage() {
  return <AuditLogsView initialSection="user-activity" />;
}
