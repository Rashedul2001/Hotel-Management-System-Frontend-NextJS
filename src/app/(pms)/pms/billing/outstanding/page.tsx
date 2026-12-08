import { BillingFoliosView } from "@/components/pms/billing/folios-view";

export default function OutstandingBalancesPage() {
  return (
    <BillingFoliosView
      outstandingOnly={true}
      title="Outstanding Balances & Unpaid Folios"
      subtitle="Monitor reservations and in-house folios with unpaid charges requiring guest settlement."
    />
  );
}
