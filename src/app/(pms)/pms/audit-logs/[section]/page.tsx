import { AuditLogsView } from "@/components/pms/audit-logs/audit-logs-view";

interface PageProps {
  params: Promise<{
    section: string;
  }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { section } = await params;
  const title = section ? `${section.charAt(0).toUpperCase() + section.slice(1)} Audit Logs | PMS` : "Audit Logs | PMS";
  return {
    title,
    description: "Detailed system audit logs and activity tracking.",
  };
}

export default async function AuditLogSectionPage({ params }: PageProps) {
  const { section } = await params;
  return <AuditLogsView initialSection={section} />;
}
