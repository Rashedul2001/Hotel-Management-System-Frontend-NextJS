"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthContext";
import { getDefaultPmsHomeRoute } from "@/lib/role-utils";

export default function PMSIndexPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    router.replace(getDefaultPmsHomeRoute(user?.roles ?? [], user?.department, user?.departmentScope));
  }, [isLoading, user?.roles, user?.department, user?.departmentScope, router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
      Loading your Velora workspace...
    </div>
  );
}
