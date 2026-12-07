import { redirect } from "next/navigation";

export default function LegacyStaffDepartmentSyncRedirectPage() {
  redirect("/pms/users/departments");
}
