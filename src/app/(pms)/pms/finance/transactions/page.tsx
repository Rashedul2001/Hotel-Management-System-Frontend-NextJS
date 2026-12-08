"use client";

import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";
import { FinanceLedgerView } from "@/components/pms/finance/finance-ledger-view";

export default function FinanceTransactionsPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.FINANCE_MANAGER]}>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <FinanceLedgerView />
      </div>
    </RoleGuard>
  );
}
