"use client";

import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";

export default function PMSCatchAllPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-xl mx-auto px-4 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs mb-6">
          <Compass className="size-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground mb-2">
          Section Consolidated
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-md mb-8">
          This route has been consolidated into the unified Hotel Velora PMS modules. Use the navigation sidebar to open the updated workspace.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/pms/dashboard" className={buttonVariants({ variant: "default" })}>
            <ArrowLeft className="mr-2 size-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </RoleGuard>
  );
}
